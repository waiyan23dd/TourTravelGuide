import re
from urllib.parse import parse_qs, urlparse

_PAIR = re.compile(r"(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)")


def coordinates_from_url(url):
    """Read common Google Maps coordinate URL formats."""
    url = (url or "").strip()
    if not url:
        return None
    parsed = urlparse(url)
    candidates = [parsed.path, parsed.query, parsed.fragment, url]
    query = parse_qs(parsed.query)
    for key in ("q", "query", "ll", "center", "destination"):
        candidates.extend(query.get(key, []))
    for candidate in candidates:
        match = _PAIR.search(candidate)
        if not match:
            special = re.search(r"!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)", candidate)
            if special:
                lat, lng = float(special.group(1)), float(special.group(2))
            else:
                continue
        else:
            lat, lng = float(match.group(1)), float(match.group(2))
        if -90 <= lat <= 90 and -180 <= lng <= 180:
            return lat, lng
    return None


def coordinates_for_destination(destination):
    """Prefer explicit DB coordinates; otherwise parse the destination's map URL."""
    if destination.latitude is not None and destination.longitude is not None:
        return float(destination.latitude), float(destination.longitude)
    return coordinates_from_url(destination.url)


def coordinates_for_hotel(hotel):
    """Prefer explicit hotel GPS coordinates, then parse its GPS URL."""
    if hotel.latitude is not None and hotel.longitude is not None:
        return float(hotel.latitude), float(hotel.longitude)
    return coordinates_from_url(hotel.gps_url)
