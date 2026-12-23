
from datetime import timedelta
from decimal import Decimal, ROUND_HALF_UP

from django.utils import timezone
from rest_framework.exceptions import ValidationError

from hotels.models import Hotel
from transportations.models import Transportation
from destinations.models import Destination
from tour_guides.models import TourGuide, GuideUnavailableDate
from .models import TravelPackage


MONEY = Decimal("0.01")


def money(value):
    return Decimal(str(value)).quantize(
        MONEY, rounding=ROUND_HALF_UP
    )


def calculate_price(
    *,
    package_type,
    start_date,
    end_date,
    travelers,
    hotel=None,
    transportation=None,
    tour_guide=None,
    itinerary=None,
    service_fee=Decimal("0.00"),
    markup_percent=Decimal("0.00")
):
    itinerary = itinerary or []

    days = (end_date - start_date).days + 1
    nights = max(days - 1, 0)

    if start_date < timezone.localdate():
        raise ValidationError(
            {"start_date": "Start date cannot be in the past."}
        )

    if days < 1 or days > 30:
        raise ValidationError(
            {"end_date": "Trip must last between 1 and 30 days."}
        )

    if travelers < 1 or travelers > 20:
        raise ValidationError(
            {"travelers": "Travelers must be between 1 and 20."}
        )

    valid_types = TravelPackage.PackageType.values
    if package_type not in valid_types:
        raise ValidationError("Invalid package type.")

    if package_type in [
        "SELF_GUIDED", "EXPLORER", "FULL_GUIDED"
    ]:
        if not hotel or not transportation:
            raise ValidationError(
                "Hotel and transportation are required."
            )

    if package_type in ["EXPLORER", "FULL_GUIDED"]:
        if not itinerary:
            raise ValidationError(
                "This package requires destinations."
            )

    if package_type == "SELF_GUIDED":
        if itinerary or tour_guide:
            raise ValidationError(
                "Self-guided packages cannot contain "
                "destinations or tour guides."
            )

    if package_type == "EXPLORER" and tour_guide:
        raise ValidationError(
            "Explorer packages cannot include a guide."
        )

    if package_type == "FULL_GUIDED" and not tour_guide:
        raise ValidationError(
            "A tour guide is required."
        )

    if package_type == "CUSTOM":
        if not any([
            hotel, transportation, tour_guide, itinerary
        ]):
            raise ValidationError(
                "Select at least one service."
            )

    for item in itinerary:
        if not 1 <= item["day_number"] <= days:
            raise ValidationError(
                "Itinerary day is outside the trip duration."
            )

    if tour_guide:
        if not tour_guide.is_active:
            raise ValidationError("Tour guide is inactive.")

        unavailable = set(
            GuideUnavailableDate.objects.filter(
                guide=tour_guide,
                date__range=(start_date, end_date)
            ).values_list("date", flat=True)
        )

        if unavailable:
            raise ValidationError(
                "Tour guide is unavailable for these dates."
            )

    # Provisional occupancy: 2 people per room
    rooms = (travelers + 1) // 2

    hotel_cost = money(
        hotel.price * nights * rooms
    ) if hotel else Decimal("0.00")

    transport_cost = money(
        transportation.price * days
    ) if transportation else Decimal("0.00")

    admission_cost = sum(
        (
            money(item["admission_price"]) * travelers
            for item in itinerary
        ),
        Decimal("0.00")
    )

    guide_cost = money(
        tour_guide.daily_rate * days
    ) if tour_guide else Decimal("0.00")

    subtotal = money(
        hotel_cost + transport_cost
        + admission_cost + guide_cost
    )

    markup_percent = Decimal(str(markup_percent))
    service_fee = money(service_fee)

    if markup_percent < 0 or service_fee < 0:
        raise ValidationError(
            "Markup and service fee cannot be negative."
        )

    markup = money(
        subtotal * markup_percent / Decimal("100")
    )

    total = money(subtotal + markup + service_fee)

    return {
        "currency": "JPY",
        "days": days,
        "nights": nights,
        "travelers": travelers,
        "rooms": rooms,
        "hotel": str(hotel_cost),
        "transportation": str(transport_cost),
        "destinations": str(admission_cost),
        "tour_guide": str(guide_cost),
        "subtotal": str(subtotal),
        "markup_percent": str(markup_percent),
        "markup_amount": str(markup),
        "service_fee": str(service_fee),
        "total": str(total),
        "per_person": str(money(total / travelers))
    }
