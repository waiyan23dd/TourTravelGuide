"""JPY transportation pricing for itinerary legs and station access.

Destination-pair fares are exact when present. If a pair has no registered fare,
we estimate its cost from the existing hub-station-to-destination fare records in
the same city, then region, then the whole catalogue. Estimates are explicitly
labelled and never presented as exact fares.
"""
from decimal import Decimal, ROUND_HALF_UP
from math import ceil

from transportations.models import TransportationMethod, TransportationFare


JPY = "JPY"
SHORT_WALK_KM = 1.5
CENT = Decimal("0.01")

# Approximate average speeds are used only to scale a hub-fare reference band to
# the route length. They are not live public-transport journey times.
ESTIMATED_SPEED_KMH = {
    "TRAIN": Decimal("30"),
    "BUS": Decimal("18"),
    "CAR": Decimal("22"),
    "BIKE": Decimal("12"),
    "WALK": Decimal("4.5"),
}


def _money(value):
    return Decimal(str(value)).quantize(CENT, rounding=ROUND_HALF_UP)


def _multiplier(method, travelers):
    travelers = max(int(travelers or 1), 1)
    if method.fare_basis == "PER_PERSON":
        return travelers
    if method.fare_basis == "PER_VEHICLE":
        return ceil(travelers / max(method.vehicle_capacity, 1))
    return 1


def _serialize_fare(fare, travelers):
    method = fare.method
    multiplier = _multiplier(method, travelers)
    fare_min = _money(Decimal(str(fare.fare_min)) * multiplier)
    fare_max = _money(Decimal(str(fare.fare_max)) * multiplier)
    return {
        "available": True,
        "is_estimate": False,
        "estimated": False,
        "method": method.name,
        "method_code": method.code,
        "fare_basis": method.fare_basis,
        "passengers": max(int(travelers or 1), 1),
        "multiplier": multiplier,
        "fare_min_per_unit": str(_money(fare.fare_min)),
        "fare_max_per_unit": str(_money(fare.fare_max)),
        "total_min": str(fare_min),
        "total_max": str(fare_max),
        "currency": fare.currency,
        "duration_min": fare.duration_min,
        "duration_max": fare.duration_max,
        "frequency": fare.frequency,
        "source_note": fare.source_note,
        "pricing_source": "DESTINATION_PAIR",
    }


def _median_decimal(values):
    values = sorted(Decimal(str(value)) for value in values if value is not None)
    if not values:
        return None
    middle = len(values) // 2
    if len(values) % 2:
        return values[middle]
    return (values[middle - 1] + values[middle]) / Decimal("2")


def _reference_fares(destination, method_code):
    """Find hub-access reference fares, preferring the destination's city."""
    base = TransportationFare.objects.filter(
        method__code=method_code,
        method__is_active=True,
        from_destination__isnull=True,
        currency=JPY,
        is_active=True,
    ).select_related("method", "to_destination__location", "to_destination__location__region")

    city_rows = list(base.filter(to_destination__location__city__iexact=destination.location.city))
    if city_rows:
        return city_rows, "CITY"

    region_rows = list(base.filter(to_destination__location__region_id=destination.location.region_id))
    if region_rows:
        return region_rows, "REGION"

    return list(base), "CATALOGUE"


def _estimate_from_hub_fares(from_destination, to_destination, method, travelers, distance_km):
    references, scope = _reference_fares(to_destination, method.code)
    if not references:
        return {
            "available": False,
            "is_estimate": False,
            "estimated": False,
            "method": method.name,
            "method_code": method.code,
            "currency": JPY,
            "reason": "No destination-pair fare or hub-station fare reference is registered for this transportation method.",
            "pricing_source": None,
        }

    reference_min = _median_decimal(row.fare_min for row in references)
    reference_max = _median_decimal(row.fare_max for row in references)
    reference_durations = [
        (Decimal(row.duration_min) + Decimal(row.duration_max)) / Decimal("2")
        for row in references
        if row.duration_min is not None and row.duration_max is not None
    ]
    reference_duration = _median_decimal(reference_durations) or Decimal("15")

    speed = ESTIMATED_SPEED_KMH.get(method.code, Decimal("20"))
    distance = max(Decimal(str(distance_km or 0)), Decimal("0"))
    estimated_minutes = max(Decimal("5"), distance / speed * Decimal("60"))

    # Bicycles in the source table are rental/usage charges, so preserve the
    # representative per-ride band. For train, bus and taxi, scale the fare band
    # upward only when the estimated trip is longer than the reference trip.
    if method.code == "BIKE":
        scale = Decimal("1")
    else:
        scale = max(Decimal("1"), estimated_minutes / max(reference_duration, Decimal("1")))

    unit_min = _money(reference_min * scale)
    unit_max = _money(reference_max * scale)
    multiplier = _multiplier(method, travelers)
    total_min = _money(unit_min * multiplier)
    total_max = _money(unit_max * multiplier)
    city_label = to_destination.location.city
    estimate_basis = (
        f"Rough estimate based on {len(references)} registered {scope.lower()} "
        f"hub-station fare record(s) for {city_label if scope == 'CITY' else 'the selected area'}, "
        f"scaled against an estimated {estimated_minutes.quantize(Decimal('1'))}-minute trip."
    )

    return {
        "available": True,
        "is_estimate": True,
        "estimated": True,
        "method": method.name,
        "method_code": method.code,
        "fare_basis": method.fare_basis,
        "passengers": max(int(travelers or 1), 1),
        "multiplier": multiplier,
        "fare_min_per_unit": str(unit_min),
        "fare_max_per_unit": str(unit_max),
        "total_min": str(total_min),
        "total_max": str(total_max),
        "currency": JPY,
        "duration_min": int(estimated_minutes.quantize(Decimal("1"))),
        "duration_max": int(estimated_minutes.quantize(Decimal("1"))),
        "frequency": "",
        "source_note": estimate_basis,
        "pricing_source": "HUB_ACCESS_REFERENCE_ESTIMATE",
        "estimate_scope": scope,
        "reference_count": len(references),
        "reference_duration_minutes": float(reference_duration),
        "estimated_route_distance_km": float(distance),
        "estimate_basis": estimate_basis,
    }


def calculate_leg_fare(from_destination, to_destination, method_code, travelers):
    """Return an exact fare only when a JPY fare exists for this directed pair."""
    fare = (
        TransportationFare.objects.filter(
            method__code=method_code,
            method__is_active=True,
            from_destination=from_destination,
            to_destination=to_destination,
            currency=JPY,
            is_active=True,
        )
        .select_related("method")
        .first()
    )
    if not fare:
        method = TransportationMethod.objects.filter(code=method_code, is_active=True).first()
        return {
            "available": False,
            "is_estimate": False,
            "estimated": False,
            "method": method.name if method else method_code,
            "method_code": method_code,
            "currency": JPY,
            "reason": "No JPY destination-to-destination fare is registered for this leg.",
            "pricing_source": None,
        }
    return _serialize_fare(fare, travelers)


def _walking_fare(travelers):
    return {
        "available": True,
        "is_estimate": False,
        "estimated": False,
        "method": "Walking",
        "method_code": "WALK",
        "fare_basis": "PER_PERSON",
        "passengers": max(int(travelers or 1), 1),
        "multiplier": 1,
        "fare_min_per_unit": "0.00",
        "fare_max_per_unit": "0.00",
        "total_min": "0.00",
        "total_max": "0.00",
        "currency": JPY,
        "duration_min": None,
        "duration_max": None,
        "frequency": "",
        "source_note": "Walking has no transportation fare; journey time is estimated separately.",
        "pricing_source": "NO_FARE_WALKING",
        "estimate_basis": "Walking is assumed to be free.",
    }


def select_leg_transportation(from_destination, to_destination, travelers, requested_method, distance_km):
    """Choose the cheapest registered or transparently estimated fare for one leg."""
    available_methods = {
        method.code: method
        for method in TransportationMethod.objects.filter(is_active=True)
    }

    if requested_method == "ALL":
        exact_fares = list(
            TransportationFare.objects.filter(
                method__is_active=True,
                from_destination=from_destination,
                to_destination=to_destination,
                currency=JPY,
                is_active=True,
            ).select_related("method")
        )
        candidates = [_serialize_fare(fare, travelers) for fare in exact_fares]
        exact_codes = {fare.method.code for fare in exact_fares}

        for method in available_methods.values():
            if method.code == "WALK":
                if distance_km <= SHORT_WALK_KM:
                    candidates.append(_walking_fare(travelers))
                continue
            if method.code in exact_codes:
                continue
            estimate = _estimate_from_hub_fares(
                from_destination, to_destination, method, travelers, distance_km
            )
            if estimate.get("available"):
                candidates.append(estimate)

        if candidates:
            return min(
                candidates,
                key=lambda item: (
                    Decimal(item["total_max"]),
                    Decimal(item["total_min"]),
                    item.get("duration_min") if item.get("duration_min") is not None else 10**9,
                    available_methods.get(item.get("method_code"), None).sort_order
                    if available_methods.get(item.get("method_code")) else 999,
                ),
            )

        fallback_code = (
            "BIKE" if distance_km <= 10 and "BIKE" in available_methods
            else "BUS" if distance_km > 10 and "BUS" in available_methods
            else "CAR" if "CAR" in available_methods
            else "TRAIN" if "TRAIN" in available_methods
            else next(iter(available_methods), None)
        )
        fallback_method = available_methods.get(fallback_code)
        return {
            "available": False,
            "is_estimate": False,
            "estimated": False,
            "method": fallback_method.name if fallback_method else "Fare not registered",
            "method_code": fallback_code,
            "currency": JPY,
            "reason": "No direct fare or usable hub-station fare reference is available for this leg.",
            "pricing_source": None,
            "selection_source": "UNPRICED_DISTANCE_FALLBACK",
        }

    exact = calculate_leg_fare(from_destination, to_destination, requested_method, travelers)
    if exact.get("available"):
        return exact

    if requested_method == "WALK":
        return _walking_fare(travelers)

    method = available_methods.get(requested_method)
    if method:
        estimate = _estimate_from_hub_fares(
            from_destination, to_destination, method, travelers, distance_km
        )
        if estimate.get("available"):
            return estimate
    return exact


def refresh_estimated_leg_fare(from_destination, to_destination, fare_data, travelers, distance_km):
    """Re-scale an estimated fare using the final OSRM route distance when known."""
    if not fare_data or not fare_data.get("is_estimate"):
        return fare_data
    if fare_data.get("method_code") == "WALK":
        return fare_data
    method = TransportationMethod.objects.filter(
        code=fare_data.get("method_code"), is_active=True
    ).first()
    if not method:
        return fare_data
    refreshed = _estimate_from_hub_fares(
        from_destination, to_destination, method, travelers, distance_km
    )
    return refreshed if refreshed.get("available") else fare_data


def _serialize_access_fare(fare, travelers):
    method = fare.method
    multiplier = _multiplier(method, travelers)
    return {
        "method": method.name,
        "method_code": method.code,
        "origin": fare.origin_label,
        "fare_min": str(_money(fare.fare_min)),
        "fare_max": str(_money(fare.fare_max)),
        "fare_min_per_unit": str(_money(fare.fare_min)),
        "fare_max_per_unit": str(_money(fare.fare_max)),
        "total_min": str(_money(Decimal(str(fare.fare_min)) * multiplier)),
        "total_max": str(_money(Decimal(str(fare.fare_max)) * multiplier)),
        "currency": fare.currency,
        "duration_min": fare.duration_min,
        "duration_max": fare.duration_max,
        "frequency": fare.frequency,
        "fare_basis": method.fare_basis,
        "passengers": max(int(travelers or 1), 1),
        "multiplier": multiplier,
        "pricing_source": "HUB_ACCESS_ONLY",
    }


def get_destination_access_fares_for_destinations(destinations, travelers=1):
    """Return hub-station-to-destination fares grouped by destination id."""
    destinations = list(destinations)
    if not destinations:
        return {}
    fares = (
        TransportationFare.objects.filter(
            to_destination_id__in=[destination.id for destination in destinations],
            from_destination__isnull=True,
            currency=JPY,
            is_active=True,
            method__is_active=True,
        )
        .select_related("method", "to_destination")
        .order_by("method__sort_order", "fare_min")
    )
    grouped = {destination.id: [] for destination in destinations}
    for fare in fares:
        grouped.setdefault(fare.to_destination_id, []).append(
            _serialize_access_fare(fare, travelers)
        )
    return grouped


def get_destination_access_fares(destination, travelers=1):
    """Return station-to-destination fare options for one itinerary stop."""
    return get_destination_access_fares_for_destinations([destination], travelers).get(destination.id, [])
