"""OSRM HTTP API helpers used by automatic and manual itinerary planning.

Coordinates throughout this module are stored as (latitude, longitude). OSRM
expects longitude,latitude in request paths.
"""

import math
import logging
import requests
from django.conf import settings


logger = logging.getLogger(__name__)


class OSRMError(Exception):
    """Raised when the configured OSRM service cannot produce a route."""


def haversine_km(a, b):
    lat1, lon1 = map(math.radians, a)
    lat2, lon2 = map(math.radians, b)
    dlat, dlon = lat2 - lat1, lon2 - lon1
    value = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    return 6371.0 * 2 * math.atan2(math.sqrt(value), math.sqrt(1 - value))


def _profile_name(profile):
    profile = (profile or "driving").lower()
    aliases = {"car": "driving", "bike": "cycling", "foot": "walking"}
    profile = aliases.get(profile, profile)
    if profile not in {"driving", "cycling", "walking"}:
        raise ValueError("Routing profile must be driving, cycling, or walking.")
    setting_name = {
        "driving": "OSRM_PROFILE_DRIVING",
        "cycling": "OSRM_PROFILE_CYCLING",
        "walking": "OSRM_PROFILE_WALKING",
    }[profile]
    return getattr(settings, setting_name, profile)


def _request(service, coordinates, profile="driving", params=None):
    if not coordinates:
        raise ValueError("At least one coordinate is required for routing.")
    base = (getattr(settings, "OSRM_BASE_URL", "") or "").strip().rstrip("/")
    if not base:
        raise OSRMError("OSRM is not configured. Set OSRM_BASE_URL in the backend .env file.")
    if len(coordinates) > 100:
        raise ValueError("OSRM supports at most 100 coordinates per request in this planner.")
    for coordinate in coordinates:
        if len(coordinate) != 2 or not (-90 <= float(coordinate[0]) <= 90) or not (-180 <= float(coordinate[1]) <= 180):
            raise ValueError("Invalid GPS coordinate. Expected latitude and longitude in valid ranges.")
    profile_name = _profile_name(profile)
    coordinate_path = ";".join(f"{float(lng):.6f},{float(lat):.6f}" for lat, lng in coordinates)
    url = f"{base}/{service}/v1/{profile_name}/{coordinate_path}"
    request_params = dict(params or {})
    headers = {"User-Agent": "TourTravelGuide-ItineraryPlanner/2.0"}

    # OSRM has no standard API-key convention. Hosted OSRM-compatible providers
    # may require a query parameter or a header; both are configurable server-side.
    api_key = getattr(settings, "OSRM_API_KEY", "")
    key_param = getattr(settings, "OSRM_API_KEY_PARAM", "")
    key_header = getattr(settings, "OSRM_API_KEY_HEADER", "")
    if api_key and key_param:
        request_params[key_param] = api_key
    if api_key and key_header:
        prefix = getattr(settings, "OSRM_API_KEY_PREFIX", "").strip()
        headers[key_header] = f"{prefix} {api_key}".strip() if prefix else api_key

    try:
        response = requests.get(
            url,
            params=request_params,
            headers=headers,
            timeout=getattr(settings, "OSRM_TIMEOUT", 15),
        )
        response.raise_for_status()
        payload = response.json()
    except requests.Timeout as exc:
        logger.warning("OSRM timeout for %s endpoint", service)
        raise OSRMError("OSRM request timed out. Please retry in a moment.") from exc
    except requests.HTTPError as exc:
        status_code = exc.response.status_code if exc.response is not None else "unknown"
        logger.warning("OSRM HTTP %s for %s endpoint", status_code, service)
        raise OSRMError(f"OSRM provider returned HTTP {status_code}. Check the base URL, API key, and provider quota.") from exc
    except (requests.RequestException, ValueError) as exc:
        logger.exception("OSRM request failed for %s endpoint", service)
        raise OSRMError(f"OSRM request failed: {exc}") from exc

    if not isinstance(payload, dict) or payload.get("code") != "Ok":
        code = payload.get("code", "UnknownError") if isinstance(payload, dict) else "InvalidResponse"
        message = payload.get("message", "") if isinstance(payload, dict) else ""
        raise OSRMError(f"OSRM {service} service returned {code}. {message}".strip())
    return payload


def build_matrices(destinations, coordinates, profile="driving"):
    """Return real OSRM road duration/distance matrices; never disguise estimates as routes."""
    payload = _request(
        "table",
        coordinates,
        profile,
        {"annotations": "duration,distance"},
    )
    durations_raw = payload.get("durations")
    distances_raw = payload.get("distances")
    if not durations_raw or not distances_raw:
        raise OSRMError("OSRM returned an incomplete table matrix.")
    durations = [[None if value is None else value / 60 for value in row] for row in durations_raw]
    distances = [[None if value is None else value / 1000 for value in row] for row in distances_raw]
    return durations, distances, f"OSRM_TABLE_{profile.upper()}", []


def route_between(coordinates, profile="driving", alternatives=2, steps=True):
    """Get full route geometry, alternatives, maneuver steps and segment annotations."""
    if len(coordinates) < 2:
        raise ValueError("A route needs at least two stops.")
    return _request(
        "route",
        coordinates,
        profile,
        {
            "alternatives": max(0, min(int(alternatives), 2)),
            "steps": "true" if steps else "false",
            "geometries": "geojson",
            "overview": "full",
            "annotations": "distance,duration,speed",
        },
    )


def optimize_trip(coordinates, profile="driving", roundtrip=False, keep_first=True, keep_last=True):
    """Order a set of waypoints with OSRM's Trip/TSP service."""
    if len(coordinates) < 2:
        raise ValueError("Add at least two stops before optimizing the route.")
    params = {
        "roundtrip": "true" if roundtrip else "false",
        "source": "first" if keep_first else "any",
        "destination": "last" if keep_last and not roundtrip else "any",
        "steps": "false",
        "geometries": "geojson",
        "overview": "simplified",
    }
    payload = _request("trip", coordinates, profile, params)
    waypoints = payload.get("waypoints") or []
    order = sorted(
        range(len(waypoints)),
        key=lambda index: waypoints[index].get("waypoint_index", index),
    )
    trip = (payload.get("trips") or [{}])[0]
    return {
        "order": order,
        "trip": trip,
        "waypoints": waypoints,
        "profile": profile,
        "source": "OSRM_TRIP",
    }


def nearest_road(coordinate, profile="driving", number=3):
    """Return nearest routable road candidates for one coordinate."""
    payload = _request(
        "nearest",
        [coordinate],
        profile,
        {"number": max(1, min(int(number), 5))},
    )
    return payload.get("waypoints", [])
