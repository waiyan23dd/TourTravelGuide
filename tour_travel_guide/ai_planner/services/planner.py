"""Database-driven itinerary generation using destination data and OSRM."""
from decimal import Decimal

from destinations.models import Destination
from .coordinates import coordinates_for_destination
from .routing import haversine_km
from .transportation_fares import select_leg_transportation
from .manual import create_plan_from_days
from .catalogue import select_budget_hotels

DEFAULT_VISIT_MINUTES = 90
MAX_DAY_MINUTES = 510  # 09:00–17:30 planning window, excluding breaks.
MAX_STOPS_PER_DAY = 5
MAX_OSRM_CANDIDATES = 100

# Local estimates used only during destination selection.
ROAD_DISTANCE_FACTOR = 1.3
AVERAGE_DRIVING_SPEED_KMH = 30.0


def build_estimated_matrices(candidates):
    """
    Build approximate distance and duration matrices locally.

    No external routing API is called here.
    Actual road distances and durations are obtained later
    using OSRM /route for the selected itinerary.
    """
    count = len(candidates)

    durations = [[0.0] * count for _ in range(count)]
    distances = [[0.0] * count for _ in range(count)]

    for i in range(count):
        for j in range(i + 1, count):

            straight_distance = haversine_km(
                candidates[i]["coordinate"],
                candidates[j]["coordinate"],
            )

            # Approximate road distance from straight-line distance.
            estimated_road_distance = (
                straight_distance * ROAD_DISTANCE_FACTOR
            )

            # Approximate driving duration.
            estimated_minutes = (
                estimated_road_distance
                / AVERAGE_DRIVING_SPEED_KMH
                * 60
            )

            distances[i][j] = estimated_road_distance
            distances[j][i] = estimated_road_distance

            durations[i][j] = estimated_minutes
            durations[j][i] = estimated_minutes

    return durations, distances

def _fee_for(destination, travelers):
    admission = getattr(destination, "admission_pricing", None)
    if admission is None:
        return Decimal("0.00"), False
    return Decimal(str(admission.price_per_person)) * travelers, True


def _hotel_budget_reserve(destinations, travelers, nights, start_date=None):
    if nights <= 0:
        return Decimal("0.00")
    selection = select_budget_hotels(
        destinations=destinations,
        travelers=travelers,
        nights=nights,
        budget_remaining=None,
        start_date=start_date,
        limit=1,
    )
    selected = selection.get("selected")
    return Decimal(str(selected["total_cost"])) if selected else Decimal("0.00")


def _estimated_leg_minutes(fare, matrix_minutes, distance_km):
    if fare.get("available"):
        low = fare.get("duration_min")
        high = fare.get("duration_max")
        if low is not None and high is not None:
            return (float(low) + float(high)) / 2
        if low is not None:
            return float(low)
        if high is not None:
            return float(high)
    # Mode-based duration fallback also applies when no usable fare reference
    # exists. In that case the leg remains visible but is not assigned a cost.
    if fare.get("method_code") == "WALK":
        return distance_km / 4.5 * 60
    if fare.get("method_code") == "BIKE":
        return distance_km / 14 * 60
    return float(matrix_minutes) if matrix_minutes is not None else None


def _central_seed(remaining, durations, fee_totals, remaining_budget):
    """Pick an affordable dense cluster centre for the next day."""
    best_index = None
    best_score = None
    for index in remaining:
        if fee_totals[index] > remaining_budget:
            continue
        nearest = sorted(
            float(durations[index][other])
            for other in remaining
            if other != index and durations[index][other] is not None
        )[:3]
        distance_score = sum(nearest) if nearest else 0
        fee_score = float(fee_totals[index]) * 0.01
        score = distance_score + fee_score
        if best_score is None or score < best_score:
            best_score = score
            best_index = index
    return best_index


def _ordered_day_candidates(day_indices, durations, distance_matrix):
    if len(day_indices) <= 2:
        return day_indices
    # The seed is retained. Each next stop is the closest routable unused stop.
    remaining = set(day_indices[1:])
    ordered = [day_indices[0]]
    while remaining:
        current = ordered[-1]
        next_index = min(
            remaining,
            key=lambda item: (
                durations[current][item] if durations[current][item] is not None else float("inf"),
                distance_matrix[current][item] if distance_matrix[current][item] is not None else float("inf"),
                item,
            ),
        )
        ordered.append(next_index)
        remaining.remove(next_index)
    return ordered


def _candidate_pool(request_data):
    locations = request_data.get("locations") or [request_data["location"]]
    queryset = (
        Destination.objects.filter(location__in=locations)
        .select_related("location", "location__region", "admission_pricing")
        .prefetch_related("categories", "seasons", "images")
        .order_by("location__region__name", "location__city", "name")
    )
    season = request_data["season"].casefold()
    candidates = []
    missing_coordinates = []
    unknown_season_ids = []
    anchor_coordinates = []
    anchor_location_id = None
    if request_data.get("scope_type") == "location":
        anchor_location_id = request_data.get("anchor_location", request_data["location"]).id
        anchor_destinations = Destination.objects.filter(location_id=anchor_location_id).select_related("location")
        anchor_coordinates = [
            coordinate for coordinate in (coordinates_for_destination(item) for item in anchor_destinations)
            if coordinate is not None
        ]

    for destination in queryset:
        coordinate = coordinates_for_destination(destination)
        if coordinate is None:
            missing_coordinates.append(destination.name)
            continue
        season_names = [item.name.casefold() for item in destination.seasons.all()]
        if season_names and season not in season_names:
            continue
        if not season_names:
            unknown_season_ids.append(destination.id)
        fee_total, fee_known = _fee_for(destination, int(request_data.get("travelers", 1)))
        visit_minutes = (
            max(int(round(float(destination.visit_duration) * 60)), 15)
            if destination.visit_duration is not None
            else DEFAULT_VISIT_MINUTES
        )
        candidates.append({
            "destination": destination,
            "coordinate": coordinate,
            "fee_total": fee_total,
            "fee_known": fee_known,
            "visit_minutes": visit_minutes,
        })

    # A selected location acts as the centre of a nearby-place search. Expand to
    # the same region, then retain only attractions within the requested radius.
    if request_data.get("scope_type") == "location":
        if anchor_coordinates:
            radius = float(request_data.get("radius_km", 25))
            candidates = [
                item for item in candidates
                if min(haversine_km(item["coordinate"], anchor) for anchor in anchor_coordinates) <= radius
            ]
        else:
            candidates = [
                item for item in candidates
                if item["destination"].location_id == anchor_location_id
            ]

    candidates.sort(key=lambda item: (
        item["fee_total"],
        item["destination"].location.city.casefold(),
        item["destination"].name.casefold(),
    ))
    if len(candidates) > MAX_OSRM_CANDIDATES:
        candidates = candidates[:MAX_OSRM_CANDIDATES]

    return candidates, missing_coordinates, unknown_season_ids


def generate_and_save_plan(user, request_data):
    """Generate and persist an itinerary without any external AI service."""
    candidates, missing_coordinates, unknown_season_ids = _candidate_pool(request_data)
    if not candidates:
        if missing_coordinates:
            sample = ", ".join(missing_coordinates[:5])
            raise ValueError(
                "No routable destinations were found. Add latitude/longitude or coordinate-based map URLs to destinations in the selected area. "
                f"Examples missing coordinates: {sample}."
            )
        raise ValueError("No destinations match this location and season. Add destination records or check their season tags.")

    travelers = int(request_data.get("travelers", 1))
    budget = Decimal(str(request_data["total_budget"]))
    number_of_days = int(request_data["number_of_days"])
    travel_method = request_data["travel_method"]
    radius = float(request_data.get("radius_km", 25))

    # The selection scope has already been restricted by city/region or radius.
    durations, distances = build_estimated_matrices(candidates)

    matrix_source = "HAVERSINE_ESTIMATE"
   
    include_hotels = bool(request_data.get("include_hotels", True))
    minimum_hotel_reserve = (
        _hotel_budget_reserve(
            [item["destination"] for item in candidates],
            travelers,
            max(number_of_days - 1, 0),
            request_data.get("start_date"),
        )
        if include_hotels else Decimal("0.00")
    )
    selection_budget = max(budget - minimum_hotel_reserve, Decimal("0.00"))

    fee_totals = [item["fee_total"] for item in candidates]
    remaining = set(range(len(candidates)))
    selected_days = []
    cumulative_fee = Decimal("0.00")
    cumulative_transport_max = Decimal("0.00")
    unpriced_selection_legs = 0

    for day_number in range(number_of_days):
        if not remaining:
            break

        remaining_budget = selection_budget - cumulative_fee - cumulative_transport_max
        seed = _central_seed(remaining, durations, fee_totals, remaining_budget)
        if seed is None:
            break

        day_indices = [seed]
        remaining.remove(seed)
        current = seed
        day_elapsed = candidates[seed]["visit_minutes"]
        proposed_fees = cumulative_fee + candidates[seed]["fee_total"]
        proposed_transport_max = cumulative_transport_max

        while remaining and len(day_indices) < MAX_STOPS_PER_DAY:
            possible = []
            for next_index in remaining:
                matrix_minutes = durations[current][next_index]
                matrix_distance = distances[current][next_index]
                if matrix_minutes is None or matrix_distance is None:
                    continue
                fare = select_leg_transportation(
                    from_destination=candidates[current]["destination"],
                    to_destination=candidates[next_index]["destination"],
                    travelers=travelers,
                    requested_method=travel_method,
                    distance_km=float(matrix_distance),
                )
                leg_minutes = _estimated_leg_minutes(fare, matrix_minutes, float(matrix_distance))
                if leg_minutes is None:
                    continue
                next_elapsed = day_elapsed + leg_minutes + candidates[next_index]["visit_minutes"]
                next_fees = proposed_fees + candidates[next_index]["fee_total"]
                next_transport_max = proposed_transport_max
                if fare.get("available"):
                    next_transport_max += Decimal(str(fare.get("total_max", "0")))
                else:
                    # Unknown-price legs are surfaced as warnings and not silently
                    # assigned a made-up fare.
                    pass
                if next_elapsed > MAX_DAY_MINUTES:
                    continue
                if next_fees + next_transport_max > selection_budget:
                    continue
                score = leg_minutes + candidates[next_index]["visit_minutes"] * 0.08
                possible.append((score, next_index, leg_minutes, fare, next_fees, next_transport_max))

            if not possible:
                break
            possible.sort(key=lambda item: (item[0], item[1]))
            _, next_index, leg_minutes, fare, proposed_fees, proposed_transport_max = possible[0]
            day_elapsed += leg_minutes + candidates[next_index]["visit_minutes"]
            if not fare.get("available"):
                unpriced_selection_legs += 1
            day_indices.append(next_index)
            remaining.remove(next_index)
            current = next_index

        day_indices = _ordered_day_candidates(day_indices, durations, distances)
        # Reconcile cost projection against the actual order that will be saved.
        day_fares_max = Decimal("0.00")
        day_fees = sum((candidates[index]["fee_total"] for index in day_indices), Decimal("0.00"))
        for from_index, to_index in zip(day_indices, day_indices[1:]):
            fare = select_leg_transportation(
                from_destination=candidates[from_index]["destination"],
                to_destination=candidates[to_index]["destination"],
                travelers=travelers,
                requested_method=travel_method,
                distance_km=float(distances[from_index][to_index] or 0),
            )
            if fare.get("available"):
                day_fares_max += Decimal(str(fare.get("total_max", "0")))
        if cumulative_fee + day_fees + cumulative_transport_max + day_fares_max > selection_budget:
            # Avoid saving a day that no longer fits the remaining budget.
            for dropped_index in day_indices[1:]:
                remaining.add(dropped_index)
            day_indices = [seed]
            day_fees = candidates[seed]["fee_total"]
            day_fares_max = Decimal("0.00")
        selected_days.append([candidates[index]["destination"].id for index in day_indices])
        cumulative_fee += day_fees
        cumulative_transport_max += day_fares_max

    selected_ids = [item_id for day in selected_days for item_id in day]
    if not selected_ids:
        raise ValueError(
            "No destinations fit the selected budget and nearby-area constraints. Increase the budget or update destination admission prices."
        )

    # Prefer the selected destination's location for the saved plan summary.
    first_destination = next(item["destination"] for item in candidates if item["destination"].id == selected_ids[0])
    save_data = dict(request_data)
    save_data["location"] = first_destination.location
    save_data["days"] = selected_days
    save_data["routing_profile"] = "mixed" if travel_method == "ALL" else request_data["routing_profile"]

    planner_metadata = {
        "source": "DATABASE",
        "selection_strategy": (
            "Local geographical proximity estimates, "
            "day-duration limits and registered JPY costs, "
            "with OSRM route calculations for selected destinations"
        ),
        "candidate_count": len(candidates),
        "selected_destination_ids": selected_ids,
        "selected_count": len(selected_ids),
        "nearby_radius_km": radius if request_data.get("scope_type") == "location" else None,
        "routing_matrix_source": matrix_source,
        "season_not_verified_destination_ids": unknown_season_ids,
        "missing_coordinate_count": len(missing_coordinates),
        "unpriced_transportation_legs_during_selection": unpriced_selection_legs,
        "hotel_budget_reserve": float(minimum_hotel_reserve),
        "include_hotels": include_hotels,
        "currency": "JPY",
    }
    return create_plan_from_days(
        user,
        save_data,
        plan_type="DATABASE",
        planner_metadata=planner_metadata,
    )
