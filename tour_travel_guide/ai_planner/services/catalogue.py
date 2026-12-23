"""Database catalogue and budget-aware hotel selection helpers."""
import math
from datetime import timedelta
from decimal import Decimal

from destinations.models import Destination
from hotels.models import Hotel
from locations.models import Location
from .coordinates import coordinates_for_destination, coordinates_for_hotel
from .transportation_fares import get_destination_access_fares_for_destinations


def _distance_km(a, b):
    radius = 6371.0
    p1, p2 = math.radians(a[0]), math.radians(b[0])
    dp = math.radians(b[0] - a[0])
    dl = math.radians(b[1] - a[1])
    value = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * radius * math.asin(min(1.0, math.sqrt(value)))


def search_planner_catalogue(*, city=None, region=None, region_id=None):
    locations = Location.objects.select_related("region").all()
    if city:
        locations = locations.filter(city__icontains=city.strip())
    if region_id:
        locations = locations.filter(region_id=region_id)
    elif region:
        locations = locations.filter(region__name__icontains=region.strip())
    locations = locations.order_by("region__name", "city", "id").distinct()
    location_ids = list(locations.values_list("id", flat=True))
    destinations = (
        Destination.objects.filter(location_id__in=location_ids)
        .select_related("location", "location__region", "admission_pricing")
        .prefetch_related("categories", "seasons", "images")
        .order_by("location__city", "name")
    )
    hotels = (
        Hotel.objects.filter(location_id__in=location_ids)
        .select_related("location", "location__region")
        .prefetch_related("available_rooms__room_type", "images", "contact_infos")
        .order_by("location__city", "name")
    )
    destination_access_fares = get_destination_access_fares_for_destinations(destinations, travelers=1)
    destination_rows = []
    for item in destinations:
        coordinates = coordinates_for_destination(item)
        admission = getattr(item, "admission_pricing", None)
        destination_rows.append({
            "id": item.id, "name": item.name, "description": item.description,
            "location": {"id": item.location_id, "city": item.location.city, "region": item.location.region.name},
            "latitude": coordinates[0] if coordinates else None,
            "longitude": coordinates[1] if coordinates else None,
            "is_routable": coordinates is not None,
            "visit_duration_hours": float(item.visit_duration) if item.visit_duration is not None else None,
            "entrance_fee_per_person": float(admission.price_per_person) if admission else None,
            "transportation_access_options": destination_access_fares.get(item.id, []),
            "categories": [x.name for x in item.categories.all()],
            "seasons": [x.name for x in item.seasons.all()],
            "opening_time": item.opening_time.strftime("%H:%M") if item.opening_time else None,
            "closing_time": item.closing_time.strftime("%H:%M") if item.closing_time else None,
            "working_days": item.working_days,
            "map_url": item.url,
            "images": [x.image.url for x in item.images.all() if x.image],
        })
    hotel_rows = []
    for item in hotels:
        rooms = list(item.available_rooms.select_related("room_type").all())
        hotel_rows.append({
            "id": item.id, "name": item.name, "description": item.description,
            "location": {"id": item.location_id, "city": item.location.city, "region": item.location.region.name},
            "latitude": float(item.latitude) if item.latitude is not None else None,
            "longitude": float(item.longitude) if item.longitude is not None else None,
            "gps_url": item.gps_url,
            "rooms": [{
                "room_type": room.room_type.name, "max_guests": room.room_type.max_guests,
                "status": room.status, "room_count": room.total, "price": float(room.price),
            } for room in rooms],
            "images": [x.image.url for x in item.images.all() if x.image],
            "contacts": [{"type": x.type, "info": x.info} for x in item.contact_infos.all()],
        })
    return {
        "filters": {"city": city, "region": region, "region_id": region_id},
        "locations": [{"id": x.id, "city": x.city, "region": x.region.name, "region_id": x.region_id} for x in locations],
        "destinations": destination_rows,
        "hotels": hotel_rows,
        "counts": {"locations": len(location_ids), "destinations": len(destination_rows), "hotels": len(hotel_rows)},
    }


def nearby_hotels_for_destinations(destinations, radius_km=50, limit=5):
    """Return hotels near each selected attraction, using GPS then region fallback."""
    destination_list = list(destinations)
    hotels = (
        Hotel.objects.all()
        .select_related("location", "location__region")
        .prefetch_related("available_rooms__room_type", "images", "contact_infos")
        .distinct()
    )
    hotel_rows = []
    for hotel in hotels:
        hotel_coordinate = coordinates_for_hotel(hotel)
        rooms = [{
            "room_type": room.room_type.name,
            "max_guests": room.room_type.max_guests,
            "status": room.status,
            "room_count": room.total,
            "price": float(room.price),
            "currency": "JPY",
        } for room in hotel.available_rooms.select_related("room_type").all()]
        images = [image.image.url for image in hotel.images.all() if image.image]
        contacts = [{"type": item.type, "info": item.info} for item in hotel.contact_infos.all()]
        for destination in destination_list:
            destination_coordinate = coordinates_for_destination(destination)
            if destination_coordinate and hotel_coordinate:
                distance = _distance_km(destination_coordinate, hotel_coordinate)
                if distance > radius_km:
                    continue
                match_type = "GPS"
            else:
                if hotel.location.region_id != destination.location.region_id:
                    continue
                distance = None
                match_type = "REGION"
            hotel_rows.append({
                "id": hotel.id, "name": hotel.name,
                "description": hotel.description,
                "location": {"city": hotel.location.city, "region": hotel.location.region.name},
                "latitude": hotel_coordinate[0] if hotel_coordinate else None,
                "longitude": hotel_coordinate[1] if hotel_coordinate else None,
                "gps_url": hotel.gps_url,
                "rooms": rooms, "images": images, "contacts": contacts,
                "near_destination_id": destination.id,
                "near_destination_name": destination.name,
                "distance_km": round(distance, 2) if distance is not None else None,
                "match_type": match_type,
            })
    hotel_rows.sort(key=lambda row: (
        0 if row["match_type"] == "GPS" else 1,
        row["distance_km"] if row["distance_km"] is not None else 999999,
        row["name"].casefold(),
    ))
    by_destination = {}
    for row in hotel_rows:
        by_destination.setdefault(row["near_destination_id"], [])
        if len(by_destination[row["near_destination_id"]]) < limit:
            by_destination[row["near_destination_id"]].append(row)
    unique = {}
    for row in hotel_rows:
        unique.setdefault(row["id"], row)
    return by_destination, list(unique.values())


def _booked_room_count(room, start_date, nights):
    if not start_date or nights <= 0:
        return 0
    from bookings.models import Booking

    checkout = start_date + timedelta(days=nights)
    bookings = Booking.objects.filter(
        bookingdetail__hotel_available_room=room,
        reservation_date__lt=checkout,
    ).exclude(status=Booking.BookingStatus.CANCELLED).distinct()
    booked = 0
    for booking in bookings:
        existing_checkout = booking.reservation_date + timedelta(days=booking.duration)
        if existing_checkout > start_date:
            booked += booking.rooms
    return booked


def select_budget_hotels(destinations, travelers, nights, budget_remaining, start_date=None, limit=5):
    """Choose room inventory within the remaining JPY budget.

    Room counts are estimated from RoomType.max_guests and current booking
    overlaps when a check-in date is supplied. Room prices are treated as JPY,
    matching the project's existing booking totals and planner currency.
    """
    if nights <= 0:
        return {"selected": None, "recommendations": [], "nights": 0, "reason": "No overnight stay is needed for a one-day trip."}

    destination_list = list(destinations)
    if not destination_list:
        return {"selected": None, "recommendations": [], "nights": nights, "reason": "No destinations were selected."}

    destination_coordinates = [coordinates_for_destination(item) for item in destination_list]
    valid_coordinates = [item for item in destination_coordinates if item]
    destination_location_ids = {item.location_id for item in destination_list}
    region_ids = {item.location.region_id for item in destination_list}
    hotels = (
        Hotel.objects.filter(location__region_id__in=region_ids)
        .select_related("location", "location__region")
        .prefetch_related("available_rooms__room_type", "images", "contact_infos")
        .distinct()
    )

    rows = []
    for hotel in hotels:
        hotel_coordinate = coordinates_for_hotel(hotel)
        distances = [
            _distance_km(coordinate, hotel_coordinate)
            for coordinate in valid_coordinates
        ] if hotel_coordinate else []
        nearest_distance = min(distances) if distances else None
        if nearest_distance is not None and nearest_distance > 50:
            continue
        if hotel_coordinate is None and hotel.location_id not in destination_location_ids:
            # Without hotel GPS, only trust the same-city relationship; a
            # region-wide match alone can select a distant property.
            continue

        for room in hotel.available_rooms.select_related("room_type").filter(status="AVAILABLE"):
            capacity = max(int(room.room_type.max_guests or 1), 1)
            rooms_needed = math.ceil(travelers / capacity)
            booked = _booked_room_count(room, start_date, nights)
            available_rooms = max(int(room.total) - booked, 0)
            if available_rooms < rooms_needed:
                continue

            price_per_room = Decimal(str(room.price or 0))
            total_cost = price_per_room * rooms_needed * nights
            fits_budget = budget_remaining is None or total_cost <= Decimal(str(budget_remaining))
            rows.append({
                "id": hotel.id,
                "name": hotel.name,
                "description": hotel.description,
                "location": {
                    "id": hotel.location_id,
                    "city": hotel.location.city,
                    "region": hotel.location.region.name,
                },
                "latitude": hotel_coordinate[0] if hotel_coordinate else None,
                "longitude": hotel_coordinate[1] if hotel_coordinate else None,
                "gps_url": hotel.gps_url,
                "images": [image.image.url for image in hotel.images.all() if image.image],
                "room_type_id": room.room_type_id,
                "room_type": room.room_type.name,
                "room_capacity": capacity,
                "rooms_required": rooms_needed,
                "available_rooms": available_rooms,
                "nights": nights,
                "price_per_room_per_night": float(price_per_room),
                "total_cost": float(total_cost),
                "currency": "JPY",
                "distance_from_nearest_attraction_km": round(nearest_distance, 2) if nearest_distance is not None else None,
                "fits_budget": fits_budget,
                "selected": False,
                "contacts": [{"type": item.type, "info": item.info} for item in hotel.contact_infos.all()],
            })

    rows.sort(key=lambda row: (
        0 if row["fits_budget"] else 1,
        row["total_cost"],
        row["distance_from_nearest_attraction_km"] if row["distance_from_nearest_attraction_km"] is not None else 999999,
        row["name"].casefold(),
    ))
    affordable = [row for row in rows if row["fits_budget"]]
    selected = dict(affordable[0]) if affordable else None
    if selected:
        selected["selected"] = True
        # Keep the selected row visible in the recommendations as well.
        rows = [selected] + [row for row in rows if row["id"] != selected["id"] or row["room_type_id"] != selected["room_type_id"]]
    recommendations = rows[:limit]
    return {
        "selected": selected,
        "recommendations": recommendations,
        "nights": nights,
        "remaining_budget": float(budget_remaining) if budget_remaining is not None else None,
        "reason": None if selected else "No available hotel room fits the remaining trip budget.",
    }
