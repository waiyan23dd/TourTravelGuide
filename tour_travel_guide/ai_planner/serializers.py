from rest_framework import serializers
from locations.models import Location
from destinations.models import Destination, Season
from .models import ItineraryPlan


class ItineraryGenerateRequestSerializer(serializers.Serializer):
    # Exactly one location scope can be supplied: a location ID, city, or region.
    location_id = serializers.PrimaryKeyRelatedField(source="location", queryset=Location.objects.select_related("region"), required=False)
    city = serializers.CharField(max_length=100, required=False)
    region = serializers.CharField(max_length=100, required=False)
    region_id = serializers.IntegerField(min_value=1, required=False)
    number_of_days = serializers.IntegerField(min_value=1, max_value=14)
    budget = serializers.DecimalField(source="total_budget", max_digits=12, decimal_places=2, min_value=0)
    travel_method = serializers.ChoiceField(choices=ItineraryPlan.TravelMethod.choices)
    season = serializers.CharField(max_length=50)
    travelers = serializers.IntegerField(min_value=1, max_value=30, default=1)
    start_date = serializers.DateField(required=False, allow_null=True)
    radius_km = serializers.DecimalField(
        max_digits=5, decimal_places=1, min_value=1, max_value=100, default=25
    )
    routing_profile = serializers.ChoiceField(choices=["driving", "cycling", "walking"], required=False)
    include_hotels = serializers.BooleanField(required=False, default=True)

    def validate_season(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Season is required.")
        if not Season.objects.filter(name__iexact=value).exists():
            available = list(Season.objects.values_list("name", flat=True))
            raise serializers.ValidationError(f"Unknown season. Available seasons: {', '.join(available)}")
        return value

    def validate(self, attrs):
        supplied = sum(bool(attrs.get(key)) for key in ("location", "city", "region", "region_id"))
        if supplied != 1:
            raise serializers.ValidationError("Provide exactly one of location_id, city, region, or region_id.")
        if attrs.get("location"):
            anchor_location = attrs["location"]
            locations = list(
                Location.objects.filter(region_id=anchor_location.region_id)
                .select_related("region")
                .order_by("region__name", "city", "id")
            )
            attrs["scope_type"] = "location"
            attrs["anchor_location"] = anchor_location
        else:
            locations = Location.objects.select_related("region").all()
            if attrs.get("city"):
                locations = locations.filter(city__icontains=attrs["city"].strip())
                attrs["scope_type"] = "city"
            elif attrs.get("region_id"):
                locations = locations.filter(region_id=attrs["region_id"])
                attrs["scope_type"] = "region"
            else:
                locations = locations.filter(region__name__icontains=attrs["region"].strip())
                attrs["scope_type"] = "region"
            locations = list(locations.order_by("region__name", "city", "id"))
        if not locations:
            raise serializers.ValidationError({"location": "No locations match the supplied city or region."})
        attrs["locations"] = locations
        attrs["location"] = attrs.get("anchor_location") or locations[0]
        method = attrs["travel_method"]
        if method == "ALL":
            # The planner resolves a mode/profile for every leg; ignore any
            # stale profile value left in a client form when switching to ALL.
            attrs.pop("routing_profile", None)
            attrs["routing_profile"] = "mixed"
        else:
            inferred = {"CAR": "driving", "BUS": "driving", "TRAIN": "driving", "BIKE": "cycling", "WALK": "walking"}[method]
            if attrs.get("routing_profile") and attrs["routing_profile"] != inferred:
                raise serializers.ValidationError({"routing_profile": "Routing profile must match the selected travel method."})
            attrs["routing_profile"] = inferred
        return attrs


class ItineraryPlanListSerializer(serializers.ModelSerializer):
    location_name = serializers.CharField(source="location.city", read_only=True)
    region_name = serializers.CharField(source="location.region.name", read_only=True)

    class Meta:
        model = ItineraryPlan
        fields = ["id", "title", "location", "location_name", "region_name", "start_date", "number_of_days", "travelers", "currency", "budget_limit", "travel_method", "season", "routing_profile", "status", "created_at", "updated_at"]


class ManualItineraryRequestSerializer(serializers.Serializer):
    location_id = serializers.PrimaryKeyRelatedField(source="location", queryset=Location.objects.select_related("region"), required=False)
    # One array per day, preserving the user's chosen order. For multi-area
    # itineraries the plan's summary location is inferred from the first stop.

    days = serializers.ListField(
        child=serializers.ListField(child=serializers.IntegerField(min_value=1), allow_empty=True, max_length=30),
        min_length=1, max_length=14,
    )
    travelers = serializers.IntegerField(min_value=1, max_value=30, default=1)
    travel_method = serializers.ChoiceField(choices=ItineraryPlan.TravelMethod.choices, default="CAR")
    routing_profile = serializers.ChoiceField(choices=["driving", "cycling", "walking"], required=False)
    title = serializers.CharField(max_length=255, required=False, allow_blank=True)
    start_date = serializers.DateField(required=False, allow_null=True)
    budget = serializers.DecimalField(source="total_budget", max_digits=12, decimal_places=2, min_value=0, required=False, allow_null=True)
    include_hotels = serializers.BooleanField(required=False, default=True)

    def validate(self, attrs):
        ids = [destination_id for day in attrs["days"] for destination_id in day]
        if not ids:
            raise serializers.ValidationError({"days": "Add at least one destination to your itinerary."})
        if len(ids) != len(set(ids)):
            raise serializers.ValidationError({"days": "A destination can only appear once in a manual itinerary."})
        found_destinations = {item.id: item for item in Destination.objects.filter(id__in=ids).select_related("location", "location__region")}
        missing = sorted(set(ids) - set(found_destinations))
        if missing:
            raise serializers.ValidationError({"days": f"These destinations could not be found: {missing}"})
        if not attrs.get("location"):
            attrs["location"] = found_destinations[ids[0]].location
        method = attrs["travel_method"]
        if method == "ALL":
            # The planner resolves a mode/profile for every leg; ignore any
            # stale profile value left in a client form when switching to ALL.
            attrs.pop("routing_profile", None)
            attrs["routing_profile"] = "mixed"
        else:
            inferred = {"CAR": "driving", "BUS": "driving", "TRAIN": "driving", "BIKE": "cycling", "WALK": "walking"}[method]
            if attrs.get("routing_profile") and attrs["routing_profile"] != inferred:
                raise serializers.ValidationError({"routing_profile": "Routing profile must match the selected travel method."})
            attrs["routing_profile"] = inferred
        return attrs


class RouteStopsRequestSerializer(serializers.Serializer):
    destination_ids = serializers.ListField(child=serializers.IntegerField(min_value=1), min_length=2, max_length=30)
    routing_profile = serializers.ChoiceField(choices=["driving", "cycling", "walking"], default="driving")

    def validate_destination_ids(self, value):
        if len(value) != len(set(value)):
            raise serializers.ValidationError("Choose each destination only once.")
        return value


class NearestRoadRequestSerializer(serializers.Serializer):
    destination_id = serializers.IntegerField(min_value=1)
    routing_profile = serializers.ChoiceField(choices=["driving", "cycling", "walking"], default="driving")
