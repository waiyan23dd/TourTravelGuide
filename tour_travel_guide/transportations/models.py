from django.db import models
from django.db.models import Q, F

class Transportation(models.Model):
    class TransportationType(models.TextChoices):
        BUS = 'BUS', 'Bus'
        CAR = 'CAR', 'Car'
        TRAIN = 'TRAIN', 'Train'
        AIRPLANE = 'AIRPLANE', 'Airplane'
        BIKE = 'BIKE', 'Bike'

    type = models.CharField(max_length=20, choices=TransportationType.choices)
    location = models.ForeignKey(
        'locations.Location', on_delete=models.CASCADE, related_name='transportations'
    )
    price = models.DecimalField(max_digits=10, decimal_places=2)
    description = models.TextField()

    def __str__(self):
        return f"{self.get_type_display()} - {self.location.town}"
    
class TransportationMethod(models.Model):

    class RoutingProfile(models.TextChoices):
        DRIVING = "driving", "Driving"
        CYCLING = "cycling", "Cycling"
        WALKING = "walking", "Walking"

    class FareBasis(models.TextChoices):
        PER_PERSON = "PER_PERSON", "Per Person"
        PER_VEHICLE = "PER_VEHICLE", "Per Vehicle"
        PER_TRIP = "PER_TRIP", "Per Trip"

    code = models.CharField(
        max_length=20,
        unique=True
    )

    name = models.CharField(max_length=100)

    routing_profile = models.CharField(
        max_length=20,
        choices=RoutingProfile.choices
    )

    fare_basis = models.CharField(
        max_length=20,
        choices=FareBasis.choices,
        default=FareBasis.PER_PERSON
    )

    # Used when calculating vehicle-based fares.
    vehicle_capacity = models.PositiveSmallIntegerField(
        default=1
    )

    is_active = models.BooleanField(default=True)

    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "name"]

    def __str__(self):
        return self.name


class TransportationFare(models.Model):

    method = models.ForeignKey(
        TransportationMethod,
        on_delete=models.PROTECT,
        related_name="fares"
    )

    # NULL means this is a hub-station access fare.
    # Otherwise, this is a destination-to-destination fare.
    from_destination = models.ForeignKey(
        "destinations.Destination",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="outgoing_transportation_fares"
    )

    to_destination = models.ForeignKey(
        "destinations.Destination",
        on_delete=models.CASCADE,
        related_name="incoming_transportation_fares"
    )

    # Example: Ueno Station, Okayama Station.
    origin_label = models.CharField(
        max_length=255,
        blank=True
    )

    fare_min = models.DecimalField(
        max_digits=12,
        decimal_places=2
    )

    fare_max = models.DecimalField(
        max_digits=12,
        decimal_places=2
    )

    currency = models.CharField(
        max_length=3,
        default="JPY"
    )

    duration_min = models.PositiveIntegerField(
        null=True,
        blank=True,
        help_text="Estimated duration in minutes."
    )

    duration_max = models.PositiveIntegerField(
        null=True,
        blank=True,
        help_text="Estimated duration in minutes."
    )

    frequency = models.CharField(
        max_length=100,
        blank=True
    )

    source_note = models.TextField(blank=True)

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["method__sort_order", "fare_min"]

        constraints = [
            models.CheckConstraint(
                condition=Q(fare_max__gte=F("fare_min")),
                name="transport_fare_max_gte_min"
            ),

            models.UniqueConstraint(
                fields=[
                    "method",
                    "from_destination",
                    "to_destination"
                ],
                condition=Q(from_destination__isnull=False),
                name="unique_destination_pair_fare"
            ),

            models.UniqueConstraint(
                fields=[
                    "method",
                    "origin_label",
                    "to_destination"
                ],
                condition=Q(from_destination__isnull=True),
                name="unique_hub_access_fare"
            ),
        ]

    def __str__(self):
        if self.from_destination:
            origin = self.from_destination.name
        else:
            origin = self.origin_label

        return (
            f"{self.method.name}: "
            f"{origin} -> {self.to_destination.name}"
        )