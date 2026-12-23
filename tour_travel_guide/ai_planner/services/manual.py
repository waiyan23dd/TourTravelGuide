"""Persistence and route construction shared by automatic and manual plans."""
from datetime import datetime, timedelta
from decimal import Decimal

from django.db import transaction

from destinations.models import Destination
from .coordinates import coordinates_for_destination
from .routing import route_between, haversine_km
from .catalogue import nearby_hotels_for_destinations, select_budget_hotels
from ..models import ItineraryPlan, ItineraryDay, ItineraryStop, ItineraryLeg
from .transportation_fares import (
    get_destination_access_fares,
    refresh_estimated_leg_fare,
    select_leg_transportation,
)

METHOD_DETAILS = {
    "CAR": ("Car / Taxi", "CAR", "driving"),
    "BUS": ("Bus", "BUS", "driving"),
    "TRAIN": ("Train", "TRAIN", "driving"),
    "BIKE": ("Bicycle / Motorbike", "BIKE", "cycling"),
    "WALK": ("Walking", "WALK", "walking"),
}

ROUTE_PROFILES = {"driving", "cycling", "walking"}
JPY = "JPY"


def _money(value):
    return float(Decimal(str(value or 0)).quantize(Decimal("0.01")))


def _instruction(step):
    maneuver = step.get("maneuver") or {}
    kind = maneuver.get("type", "continue")
    modifier = maneuver.get("modifier", "")
    road = step.get("name") or step.get("ref") or "the road"
    if kind == "depart":
        return f"Head {modifier} on {road}" if modifier else f"Start on {road}"
    if kind == "arrive":
        return "Arrive at your destination"
    return f"{(modifier or kind.replace('_', ' ')).capitalize()} onto {road}"


def _destination_snapshot(destination, coordinate, arrival, departure, travelers):
    admission = getattr(destination, "admission_pricing", None)
    fee_known = admission is not None
    fee_per_person = Decimal(str(admission.price_per_person)) if fee_known else Decimal("0.00")
    fee_total = fee_per_person * travelers
    visit_minutes = int(round(float(destination.visit_duration or 1.5) * 60))
    return {
        "destination_id": destination.id,
        "name": destination.name,
        "description": destination.description,
        "url": destination.url,
        "map_url": destination.url,
        "latitude": coordinate[0],
        "longitude": coordinate[1],
        "images": [image.image.url for image in destination.images.all() if image.image and image.image.name],
        "categories": [category.name for category in destination.categories.all()],
        "seasons": [season.name for season in destination.seasons.all()],
        "opening_time": destination.opening_time.strftime("%H:%M") if destination.opening_time else None,
        "closing_time": destination.closing_time.strftime("%H:%M") if destination.closing_time else None,
        "working_days": destination.working_days,
        "arrival_time": arrival,
        "departure_time": departure,
        "visit_duration_minutes": visit_minutes,
        "entrance_fee_per_person": _money(fee_per_person) if fee_known else None,
        "entrance_fee_total": _money(fee_total) if fee_known else None,
        "entrance_fee_known": fee_known,
        "currency": JPY,
    }


def _merge_line_coordinates(existing, new):
    if not new:
        return existing
    if existing and existing[-1] == new[0]:
        existing.extend(new[1:])
    else:
        existing.extend(new)
    return existing


def _route_leg_payload(raw_leg, profile):
    instructions = []
    leg_coordinates = []
    for step in raw_leg.get("steps") or []:
        step_geometry = (step.get("geometry") or {}).get("coordinates", [])
        _merge_line_coordinates(leg_coordinates, step_geometry)
        instructions.append({
            "instruction": _instruction(step),
            "distance_km": round(float(step.get("distance", 0)) / 1000, 3),
            "duration_minutes": round(float(step.get("duration", 0)) / 60, 1),
            "road_name": step.get("name") or "",
            "maneuver": step.get("maneuver") or {},
        })
    return instructions, leg_coordinates


@transaction.atomic
def create_plan_from_days(user, request_data, plan_type="MANUAL", planner_metadata=None):
    location = request_data["location"]
    travel_method = request_data.get("travel_method", "CAR")
    profile = request_data.get("routing_profile", "driving")
    if travel_method == "ALL":
        if profile != "mixed":
            raise ValueError("ALL transportation must use per-leg routing profiles.")
    else:
        method_details = METHOD_DETAILS.get(travel_method)
        if not method_details:
            raise ValueError("Select a supported transportation method.")
        if profile != method_details[2]:
            raise ValueError(f"Travel method {travel_method} requires the {method_details[2]} routing profile.")

    day_ids = request_data["days"]
    all_ids = [destination_id for ids in day_ids for destination_id in ids]
    if not all_ids:
        raise ValueError("Add at least one destination to your itinerary.")
    if len(all_ids) != len(set(all_ids)):
        raise ValueError("A destination can only appear once in an itinerary.")

    queryset = Destination.objects.filter(id__in=all_ids).select_related(
        "location", "location__region", "admission_pricing"
    ).prefetch_related("categories", "seasons", "images")
    destination_map = {item.id: item for item in queryset}
    missing = [item_id for item_id in all_ids if item_id not in destination_map]
    if missing:
        raise ValueError(f"These destinations could not be found: {missing}")

    ordered_destinations = [destination_map[item_id] for item_id in all_ids]
    include_hotels = bool(request_data.get("include_hotels", True))
    if include_hotels:
        nearby_hotels_by_destination, nearby_hotel_rows = nearby_hotels_for_destinations(ordered_destinations)
    else:
        nearby_hotels_by_destination, nearby_hotel_rows = {}, []
    travelers = int(request_data.get("travelers", 1))
    currency = JPY
    number_of_days = len(day_ids)
    start_date = request_data.get("start_date")
    budget = request_data.get("total_budget")
    budget_value = Decimal(str(budget)) if budget is not None else None

    totals = {
        "visit": 0.0,
        "travel": 0.0,
        "distance": 0.0,
        "fees": Decimal("0.00"),
        "transportation_min": Decimal("0.00"),
        "transportation_max": Decimal("0.00"),
    }
    unknown_fee_stops = 0
    unpriced_legs = 0
    estimated_legs = 0
    warnings = []
    days_result = []

    for day_number, ids in enumerate(day_ids, start=1):
        ordered = [destination_map[item_id] for item_id in ids]
        coordinates = []
        for destination in ordered:
            coordinate = coordinates_for_destination(destination)
            if coordinate is None:
                raise ValueError(
                    f"{destination.name} has no usable GPS coordinates. Add latitude/longitude or a coordinate-based map URL."
                )
            coordinates.append(coordinate)

        clock = datetime.strptime("09:00", "%H:%M")
        stop_rows, leg_rows = [], []
        day_visit = 0.0
        day_travel = 0.0
        day_distance = 0.0
        day_fees = Decimal("0.00")
        day_transport_min = Decimal("0.00")
        day_transport_max = Decimal("0.00")
        day_transport_estimated_legs = 0

        leg_choices = []
        for index in range(1, len(ordered)):
            previous = ordered[index - 1]
            destination = ordered[index]
            straight_distance = haversine_km(coordinates[index - 1], coordinates[index])
            choice = select_leg_transportation(
                from_destination=previous,
                to_destination=destination,
                travelers=travelers,
                requested_method=travel_method,
                distance_km=straight_distance,
            )
            chosen_code = choice.get("method_code")
            method_record = None
            if chosen_code:
                from transportations.models import TransportationMethod
                method_record = TransportationMethod.objects.filter(code=chosen_code, is_active=True).first()
            if method_record and method_record.routing_profile in ROUTE_PROFILES:
                selected_profile = method_record.routing_profile
            elif chosen_code == "WALK":
                selected_profile = "walking"
            elif chosen_code == "BIKE":
                selected_profile = "cycling"
            elif travel_method in METHOD_DETAILS:
                selected_profile = METHOD_DETAILS[travel_method][2]
            else:
                selected_profile = "driving"
            if selected_profile not in ROUTE_PROFILES:
                selected_profile = "driving"
            leg_choices.append({"fare": choice, "profile": selected_profile})

        route_payloads = [None] * len(leg_choices)

        if len(coordinates) >= 2:

            start = 0

            while start < len(leg_choices):

                route_profile = leg_choices[start]["profile"]

                # Group consecutive legs using the same routing profile.
                end = start + 1

                while (
                    end < len(leg_choices)
                    and leg_choices[end]["profile"] == route_profile
                ):
                    end += 1

                # One request for this group of consecutive legs.
                segment_coordinates = coordinates[start:end + 1]

                route_payload = route_between(
                    segment_coordinates,
                    profile=route_profile,
                    alternatives=0,
                    steps=True,
                )

                route = (route_payload.get("routes") or [None])[0]

                if not route:
                    raise ValueError(
                        f"OSRM did not return a route for Day {day_number}."
                    )

                route_legs = route.get("legs") or []

                expected_legs = end - start

                if len(route_legs) != expected_legs:
                    raise ValueError(
                        f"OSRM returned incomplete travel-leg data "
                        f"for Day {day_number}."
                    )

                waypoints = route_payload.get("waypoints") or []

                for offset, raw_leg in enumerate(route_legs):

                    route_payloads[start + offset] = {
                        "payload": {
                            "waypoints": waypoints[offset:offset + 2]
                        },
                        "route": route,
                        "leg": raw_leg,
                    }

                start = end
        elif len(ordered) == 1:
            warnings.append(f"Day {day_number} has one destination; no inter-destination route is required.")

        merged_geometry = []
        route_leg_snapshots = []
        for index, destination in enumerate(ordered):
            if index:
                previous = ordered[index - 1]
                choice = leg_choices[index - 1]
                selected_profile = choice["profile"]
                route_data = route_payloads[index - 1]
                raw_leg = route_data["leg"]
                duration_minutes = float(raw_leg.get("duration", 0)) / 60
                distance_km = float(raw_leg.get("distance", 0)) / 1000
                clock += timedelta(seconds=float(raw_leg.get("duration", 0)))
                instructions, leg_coordinates = _route_leg_payload(raw_leg, selected_profile)
                _merge_line_coordinates(merged_geometry, leg_coordinates)

                fare_data = refresh_estimated_leg_fare(
                    previous, destination, choice["fare"], travelers, distance_km
                )
                choice["fare"] = fare_data
                if fare_data.get("available"):
                    fare_min = Decimal(str(fare_data.get("total_min", "0")))
                    fare_max = Decimal(str(fare_data.get("total_max", "0")))
                    day_transport_min += fare_min
                    day_transport_max += fare_max
                    totals["transportation_min"] += fare_min
                    totals["transportation_max"] += fare_max
                    if fare_data.get("is_estimate"):
                        day_transport_estimated_legs += 1
                        estimated_legs += 1
                    transportation_name = fare_data.get("method") or selected_profile.title()
                    transportation_type = fare_data.get("method_code") or "WALK"
                else:
                    unpriced_legs += 1
                    transportation_name = fare_data.get("method") or "Fare not registered"
                    transportation_type = fare_data.get("method_code") or "UNPRICED"

                leg_data = {
                    "from_destination_id": previous.id,
                    "from_name": previous.name,
                    "to_destination_id": destination.id,
                    "to_name": destination.name,
                    "distance_km": round(distance_km, 3),
                    "duration_minutes": round(duration_minutes, 2),
                    "distance_meters": round(float(raw_leg.get("distance", 0)), 1),
                    "duration_seconds": round(float(raw_leg.get("duration", 0)), 1),
                    "route_source": "OSRM_ROUTE",
                    "routing_profile": selected_profile,
                    "transportation": {
                        "name": transportation_name,
                        "type": transportation_type,
                        "selection_mode": "CHEAPEST_AVAILABLE" if travel_method == "ALL" else "USER_SELECTED",
                    },
                    "geometry": {"type": "LineString", "coordinates": leg_coordinates} if leg_coordinates else None,
                    "instructions": instructions,
                    "transportation_fare": fare_data,
                }
                leg_rows.append(leg_data)
                route_leg_snapshots.append(raw_leg)
                day_travel += duration_minutes
                day_distance += distance_km

            arrival = clock.strftime("%H:%M")
            visit_minutes = int(round(float(destination.visit_duration or 1.5) * 60))
            clock += timedelta(minutes=visit_minutes)
            departure = clock.strftime("%H:%M")
            stop_data = _destination_snapshot(destination, coordinates[index], arrival, departure, travelers)
            stop_data["transportation_access_options"] = get_destination_access_fares(
                destination, travelers=travelers
            )
            stop_data["nearby_hotels"] = nearby_hotels_by_destination.get(destination.id, [])
            if not stop_data["entrance_fee_known"]:
                unknown_fee_stops += 1
            else:
                day_fees += Decimal(str(stop_data["entrance_fee_total"]))
            stop_rows.append(stop_data)
            day_visit += visit_minutes

        route_info = None
        if leg_rows:
            route_info = {
                "profile": "mixed" if travel_method == "ALL" else profile,
                "distance_meters": sum(float(item.get("distance", 0)) for item in route_leg_snapshots),
                "distance_km": round(sum(float(item.get("distance", 0)) for item in route_leg_snapshots) / 1000, 3),
                "duration_seconds": sum(float(item.get("duration", 0)) for item in route_leg_snapshots),
                "duration_minutes": round(sum(float(item.get("duration", 0)) for item in route_leg_snapshots) / 60, 2),
                "geometry": {"type": "LineString", "coordinates": merged_geometry} if merged_geometry else None,
                "legs": route_leg_snapshots,
                "waypoints": (
                    (route_payloads[0]["payload"].get("waypoints") or [])[:1]
                    + [
                        (item["payload"].get("waypoints") or [{}, {}])[-1]
                        for item in route_payloads
                    ]
                ),
                "source": "OSRM_ROUTE",
            }

        day_stats = {
            "visit_duration_minutes": round(day_visit),
            "travel_duration_minutes": round(day_travel),
            "total_duration_minutes": round(day_visit + day_travel),
            "travel_distance_km": round(day_distance, 3),
            "entrance_fee_total": _money(day_fees),
            "transportation_fare_min": _money(day_transport_min),
            "transportation_fare_max": _money(day_transport_max),
            "transportation_estimated_legs": day_transport_estimated_legs,
            "currency": JPY,
        }
        day_date = (start_date + timedelta(days=day_number - 1)).isoformat() if start_date else None
        day_city = ordered[0].location.city if ordered else location.city
        day_region = ordered[0].location.region.name if ordered else location.region.name
        days_result.append({
            "day_number": day_number,
            "date": day_date,
            "title": f"Day {day_number} — {day_city}",
            "location": {"city": day_city, "region": day_region},
            "stops": stop_rows,
            "legs": leg_rows,
            "route": route_info,
            "statistics": day_stats,
        })
        totals["visit"] += day_visit
        totals["travel"] += day_travel
        totals["distance"] += day_distance
        totals["fees"] += day_fees

    if travel_method in {"BUS", "TRAIN"} or (
        travel_method == "ALL" and any(
            leg.get("transportation", {}).get("type") in {"BUS", "TRAIN"}
            for day in days_result for leg in day["legs"]
        )
    ):
        warnings.append(
            "OSRM uses a road network for bus/train legs; it does not provide public-transport timetables, station changes or live service status. Registered database fares are shown separately."
        )
    if unknown_fee_stops:
        warnings.append(
            f"{unknown_fee_stops} selected destination(s) have no admission-fee record. Their fees are unknown and are excluded from the JPY estimate."
        )
    if estimated_legs:
        warnings.append(
            f"{estimated_legs} transportation leg(s) use rough JPY fare estimates derived from registered hub-station-to-destination fare records. These are planning estimates, not live quotes."
        )
    if unpriced_legs:
        warnings.append(
            f"{unpriced_legs} transportation leg(s) have no usable destination-pair fare or hub-fare reference and are excluded from transportation totals. Station-to-destination access fares are listed separately for each stop."
        )
    if any(destination.visit_duration is None for destination in ordered_destinations):
        warnings.append("Some destinations have no stored visit duration; the planner used a 90-minute default for scheduling.")
    warnings.append("OSRM durations are route estimates and may not include live traffic or transit waiting time.")
    warnings.append("All planner costs are presented in JPY.")
    if include_hotels:
        warnings.append("Hotel room prices are treated as per-room, per-night prices.")

    entrance_fees = totals["fees"]
    transport_min = totals["transportation_min"]
    transport_max = totals["transportation_max"]
    known_cost_before_hotel_max = entrance_fees + transport_max
    remaining_for_hotel = (
        max(budget_value - known_cost_before_hotel_max, Decimal("0.00"))
        if budget_value is not None else None
    )
    if include_hotels:
        hotel_selection = select_budget_hotels(
            destinations=ordered_destinations,
            travelers=travelers,
            nights=max(number_of_days - 1, 0),
            budget_remaining=remaining_for_hotel,
            start_date=start_date,
        )
        selected_hotel = hotel_selection.get("selected")
        hotel_cost = Decimal(str(selected_hotel["total_cost"])) if selected_hotel else Decimal("0.00")
        if number_of_days > 1 and not selected_hotel:
            warnings.append(hotel_selection.get("reason") or "No suitable hotel could be selected within the remaining budget.")
    else:
        hotel_selection = {"selected": None, "included": False, "reason": "Hotels were excluded from this itinerary."}
        selected_hotel = None
        hotel_cost = Decimal("0.00")

    known_min = entrance_fees + transport_min + hotel_cost
    known_max = entrance_fees + transport_max + hotel_cost
    budget_remaining_min = (budget_value - known_max) if budget_value is not None else None
    budget_remaining_max = (budget_value - known_min) if budget_value is not None else None
    if budget_value is not None and known_max > budget_value:
        warnings.append(
            "The estimated itinerary cost exceeds the budget limit. Review the selected destinations, transportation, or hotel choice."
        )

    priced_legs = sum(
        1
        for day in days_result
        for leg in day["legs"]
        if leg.get("transportation_fare", {}).get("available", False)
    )
    exact_priced_legs = sum(
        1
        for day in days_result
        for leg in day["legs"]
        if leg.get("transportation_fare", {}).get("available", False)
        and not leg.get("transportation_fare", {}).get("is_estimate", False)
    )
    total_attractions = sum(len(day["stops"]) for day in days_result)
    locations_used = {
        destination.location_id: destination.location
        for destination in ordered_destinations
    }
    result = {
        "plan_id": None,
        "plan_type": plan_type,
        "trip_overview": {
            "location": {"id": location.id, "city": location.city, "region": location.region.name},
            "locations": [
                {"id": loc.id, "city": loc.city, "region": loc.region.name}
                for loc in sorted(locations_used.values(), key=lambda item: (item.region.name, item.city, item.id))
            ],
            "number_of_days": number_of_days,
            "travelers": travelers,
            "currency": currency,
            "budget": _money(budget) if budget is not None else None,
            "travel_method": travel_method,
            "season": request_data.get("season"),
            "total_attractions": total_attractions,
            "total_visit_duration_minutes": round(totals["visit"]),
            "total_travel_duration_minutes": round(totals["travel"]),
            "total_travel_distance_km": round(totals["distance"], 3),
            "total_estimated_entrance_fees": _money(entrance_fees),
            "total_transportation_fare_min": _money(transport_min),
            "total_transportation_fare_max": _money(transport_max),
            "include_hotels": include_hotels,
            "total_hotel_cost": _money(hotel_cost) if include_hotels and selected_hotel else (0.0 if not include_hotels else None),
            "unpriced_transportation_legs": unpriced_legs,
            "estimated_transportation_legs": estimated_legs,
            "exact_priced_transportation_legs": exact_priced_legs,
            "unknown_entrance_fee_stops": unknown_fee_stops,
            "route_source": "OSRM_ROUTE",
            "routing_profile": profile,
        },
        "budget_breakdown": {
            "currency": currency,
            "entrance_fees": _money(entrance_fees),
            "entrance_fees_unknown_stops": unknown_fee_stops,
            "transportation": {
                "minimum": _money(transport_min),
                "maximum": _money(transport_max),
                "priced_legs": priced_legs,
                "unpriced_legs": unpriced_legs,
                "estimated_legs": estimated_legs,
                "exact_priced_legs": exact_priced_legs,
                "estimate_basis": "Direct destination-pair fares where registered; otherwise approximate fares based on local hub-station fare records.",
            },
            "include_hotels": include_hotels,
            "accommodation": {
                "hotel_id": selected_hotel["id"],
                "hotel_name": selected_hotel["name"],
                "room_type": selected_hotel["room_type"],
                "rooms": selected_hotel["rooms_required"],
                "nights": selected_hotel["nights"],
                "total_cost": _money(hotel_cost),
            } if selected_hotel else None,
            "meals": None,
            "estimated_known_total_min": _money(known_min),
            "estimated_known_total_max": _money(known_max),
            "budget_limit": _money(budget) if budget is not None else None,
            "budget_remaining_min": _money(budget_remaining_min) if budget_remaining_min is not None else None,
            "budget_remaining_max": _money(budget_remaining_max) if budget_remaining_max is not None else None,
            "not_included": [
                "Unknown destination entrance fees",
                "Transportation legs without any registered fare reference",
                "Meals and other personal expenses",
            ],
        },
        "cost_summary": {
            "currency": currency,
            "entrance_fees": _money(entrance_fees),
            "transportation_min": _money(transport_min),
            "transportation_max": _money(transport_max),
            "include_hotels": include_hotels,
            "hotel": _money(hotel_cost) if include_hotels and selected_hotel else (0.0 if not include_hotels else None),
            "estimated_total_min": _money(known_min),
            "estimated_total_max": _money(known_max),
            "budget": _money(budget) if budget is not None else None,
            "remaining_min": _money(budget_remaining_min) if budget_remaining_min is not None else None,
            "remaining_max": _money(budget_remaining_max) if budget_remaining_max is not None else None,
        },
        "days": days_result,
        "include_hotels": include_hotels,
        "hotels": nearby_hotel_rows,
        "hotel_selection": hotel_selection,
        "warnings": warnings,
        "total_transportation_fare_min": _money(transport_min),
        "total_transportation_fare_max": _money(transport_max),
        "unpriced_transportation_legs": unpriced_legs,
        "estimated_transportation_legs": estimated_legs,
    }
    if planner_metadata:
        result["planner"] = planner_metadata

    title = request_data.get("title") or f"{location.city} {number_of_days}-day {plan_type.lower()} itinerary"
    plan_status = ItineraryPlan.Status.MANUAL if plan_type == "MANUAL" else ItineraryPlan.Status.GENERATED
    plan = ItineraryPlan.objects.create(
        user=user,
        location=location,
        title=title[:255],
        start_date=start_date,
        number_of_days=number_of_days,
        travelers=travelers,
        currency=JPY,
        budget_limit=budget_value,
        travel_method=travel_method,
        season=request_data.get("season", ""),
        routing_profile=profile,
        status=plan_status,
        preferences={
            "plan_type": plan_type,
            "travel_method": travel_method,
            "routing_profile": profile,
            "season": request_data.get("season"),
            "budget": _money(budget) if budget is not None else None,
            "include_hotels": include_hotels,
            "currency": JPY,
            "days": day_ids,
            "radius_km": _money(request_data.get("radius_km", 25)),
        },
        result=result,
    )

    for day_data in days_result:
        day_obj = ItineraryDay.objects.create(
            plan=plan,
            day_number=day_data["day_number"],
            title=day_data["title"],
            summary=day_data["statistics"],
        )
        for order, stop in enumerate(day_data["stops"], start=1):
            ItineraryStop.objects.create(
                day=day_obj,
                destination_id=stop["destination_id"],
                visit_order=order,
                arrival_time=datetime.strptime(stop["arrival_time"], "%H:%M").time(),
                departure_time=datetime.strptime(stop["departure_time"], "%H:%M").time(),
                estimated_visit_minutes=stop["visit_duration_minutes"],
                entrance_fee_total=Decimal(str(stop.get("entrance_fee_total") or 0)),
                snapshot=stop,
            )
        for order, leg in enumerate(day_data["legs"], start=1):
            ItineraryLeg.objects.create(
                day=day_obj,
                from_destination_id=leg["from_destination_id"],
                to_destination_id=leg["to_destination_id"],
                leg_order=order,
                distance_km=Decimal(str(leg["distance_km"])),
                duration_minutes=max(0, int(round(leg["duration_minutes"]))),
                transportation_type=leg.get("transportation", {}).get("type", "UNPRICED"),
                snapshot=leg,
            )

    result["plan_id"] = plan.id
    plan.result = result
    plan.save(update_fields=["result", "updated_at"])
    return plan


def create_manual_plan(user, request_data):
    return create_plan_from_days(user, request_data, plan_type="MANUAL")
