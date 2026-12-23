from django.conf import settings
from django.db import models


class ItineraryPlan(models.Model):
    class Status(models.TextChoices):
        GENERATED = "GENERATED", "Database generated"
        EDITED = "EDITED", "Edited"
        MANUAL = "MANUAL", "Manual"

    class TravelMethod(models.TextChoices):
        ALL = "ALL", "Automatic (best-value mix)"
        CAR = "CAR", "Car / Taxi"
        BIKE = "BIKE", "Bicycle / Motorbike"
        WALK = "WALK", "Walking"
        BUS = "BUS", "Bus"
        TRAIN = "TRAIN", "Train"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="itinerary_plans")
    location = models.ForeignKey("locations.Location", on_delete=models.PROTECT, related_name="itinerary_plans")
    title = models.CharField(max_length=255)
    start_date = models.DateField(null=True, blank=True)
    number_of_days = models.PositiveSmallIntegerField()
    travelers = models.PositiveSmallIntegerField(default=1)
    currency = models.CharField(max_length=3, default="JPY")
    budget_limit = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    travel_method = models.CharField(max_length=12, choices=TravelMethod.choices, default=TravelMethod.CAR)
    season = models.CharField(max_length=50, blank=True)
    routing_profile = models.CharField(max_length=20, default="driving")
    preferences = models.JSONField(default=dict)
    result = models.JSONField(default=dict)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.GENERATED)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["user", "-created_at"])]

    def __str__(self):
        return f"{self.title} ({self.user_id})"


class ItineraryDay(models.Model):
    plan = models.ForeignKey(ItineraryPlan, on_delete=models.CASCADE, related_name="days")
    day_number = models.PositiveSmallIntegerField()
    title = models.CharField(max_length=255, blank=True)
    summary = models.JSONField(default=dict)

    class Meta:
        ordering = ["day_number"]
        constraints = [models.UniqueConstraint(fields=["plan", "day_number"], name="unique_plan_day_number")]


class ItineraryStop(models.Model):
    day = models.ForeignKey(ItineraryDay, on_delete=models.CASCADE, related_name="stops")
    destination = models.ForeignKey("destinations.Destination", on_delete=models.SET_NULL, null=True, blank=True, related_name="planned_stops")
    visit_order = models.PositiveSmallIntegerField()
    arrival_time = models.TimeField(null=True, blank=True)
    departure_time = models.TimeField(null=True, blank=True)
    estimated_visit_minutes = models.PositiveIntegerField(default=0)
    entrance_fee_total = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    snapshot = models.JSONField(default=dict)

    class Meta:
        ordering = ["visit_order"]
        constraints = [models.UniqueConstraint(fields=["day", "visit_order"], name="unique_day_stop_order")]


class ItineraryLeg(models.Model):
    day = models.ForeignKey(ItineraryDay, on_delete=models.CASCADE, related_name="legs")
    from_destination = models.ForeignKey("destinations.Destination", on_delete=models.SET_NULL, null=True, blank=True, related_name="outgoing_itinerary_legs")
    to_destination = models.ForeignKey("destinations.Destination", on_delete=models.SET_NULL, null=True, blank=True, related_name="incoming_itinerary_legs")
    leg_order = models.PositiveSmallIntegerField()
    distance_km = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    duration_minutes = models.PositiveIntegerField(default=0)
    transportation_type = models.CharField(max_length=20, blank=True)
    snapshot = models.JSONField(default=dict)

    class Meta:
        ordering = ["leg_order"]
        constraints = [models.UniqueConstraint(fields=["day", "leg_order"], name="unique_day_leg_order")]
