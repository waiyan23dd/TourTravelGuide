
from decimal import Decimal
from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models


class TravelPackage(models.Model):

    class PackageType(models.TextChoices):
        SELF_GUIDED = "SELF_GUIDED", "Self Guided"
        EXPLORER = "EXPLORER", "Explorer"
        FULL_GUIDED = "FULL_GUIDED", "Fully Guided"
        CUSTOM = "CUSTOM", "Custom"

    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)

    package_type = models.CharField(
        max_length=20,
        choices=PackageType.choices
    )

    location = models.ForeignKey(
        "locations.Location",
        on_delete=models.PROTECT,
        related_name="travel_packages"
    )

    hotel = models.ForeignKey(
        "hotels.Hotel",
        on_delete=models.PROTECT,
        null=True,
        blank=True
    )

    transportation = models.ForeignKey(
        "transportations.Transportation",
        on_delete=models.PROTECT,
        null=True,
        blank=True
    )

    tour_guide = models.ForeignKey(
        "tour_guides.TourGuide",
        on_delete=models.PROTECT,
        null=True,
        blank=True
    )

    duration_days = models.PositiveIntegerField(default=1)

    # Fixed service charge per order
    service_fee = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[MinValueValidator(Decimal("0.00"))]
    )

    # Percentage added to component costs
    markup_percent = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=Decimal("10.00"),
        validators=[MinValueValidator(Decimal("0.00"))]
    )

    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class PackageDestination(models.Model):
    package = models.ForeignKey(
        TravelPackage,
        on_delete=models.CASCADE,
        related_name="itinerary"
    )

    destination = models.ForeignKey(
        "destinations.Destination",
        on_delete=models.PROTECT
    )

    day_number = models.PositiveIntegerField()
    visit_order = models.PositiveIntegerField(default=1)

    admission_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[MinValueValidator(Decimal("0.00"))]
    )

    notes = models.TextField(blank=True)

    class Meta:
        ordering = ["day_number", "visit_order"]
        constraints = [
            models.UniqueConstraint(
                fields=["package", "day_number", "visit_order"],
                name="unique_package_visit_position"
            )
        ]


class PackageOrder(models.Model):

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        CONFIRMED = "CONFIRMED", "Confirmed"
        CANCELLED = "CANCELLED", "Cancelled"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="package_orders"
    )

    package = models.ForeignKey(
        TravelPackage,
        on_delete=models.PROTECT,
        null=True,
        blank=True
    )

    package_type = models.CharField(max_length=20)

    start_date = models.DateField()
    end_date = models.DateField()
    travelers = models.PositiveIntegerField()

    hotel = models.ForeignKey(
        "hotels.Hotel",
        on_delete=models.PROTECT,
        null=True,
        blank=True
    )

    transportation = models.ForeignKey(
        "transportations.Transportation",
        on_delete=models.PROTECT,
        null=True,
        blank=True
    )

    tour_guide = models.ForeignKey(
        "tour_guides.TourGuide",
        on_delete=models.PROTECT,
        null=True,
        blank=True
    )

    # Snapshot of the complete pricing calculation
    price_breakdown = models.JSONField(default=dict)

    # Snapshot of destination selections and itinerary
    itinerary_snapshot = models.JSONField(default=list)

    total_price = models.DecimalField(
        max_digits=12,
        decimal_places=2
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Package order #{self.pk}"
