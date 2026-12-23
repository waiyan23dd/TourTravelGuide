
from rest_framework import serializers
from .models import TravelPackage, PackageDestination, PackageOrder
from hotels.models import Hotel
from transportations.models import Transportation
from destinations.models import Destination
from tour_guides.models import TourGuide
from locations.models import Location
from locations.serializers import LocationReadSerializer
from hotels.serializers import HotelReadSerializer
from transportations.serializers import TransportationReadSerializer
class PackageDestinationSerializer(serializers.ModelSerializer):
    class Meta:
        model = PackageDestination
        fields = [
            "id", "package","destination", "day_number",
            "visit_order", "admission_price", "notes"
        ]
        read_only_fields = ["id"]


class TravelPackageSerializer(serializers.ModelSerializer):
    itinerary = PackageDestinationSerializer(
        many=True, read_only=True
    )

    location = LocationReadSerializer(read_only=True)

    hotel = HotelReadSerializer(read_only=True)

    transportation = TransportationReadSerializer(read_only=True)

    location_id = serializers.PrimaryKeyRelatedField(
        queryset=Location.objects.all(),
        source="location",
        write_only=True
    )

    hotel_id = serializers.PrimaryKeyRelatedField(
        queryset=Hotel.objects.all(),
        source="hotel",
        write_only=True
    )

    transportation_id = serializers.PrimaryKeyRelatedField(
        queryset=Transportation.objects.all(),
        source="transportation",
        write_only=True
    )

    class Meta:
        model = TravelPackage
        fields = [
            "id", "name", "description", "package_type",
            "location", "location_id",
            "hotel", "hotel_id",
            "transportation", "transportation_id",
            "tour_guide", "duration_days", "service_fee",
            "markup_percent", "is_active", "created_at",
            "itinerary"
        ]

        read_only_fields = ["id", "created_at"]

class QuoteDestinationSerializer(serializers.Serializer):
    destination = serializers.PrimaryKeyRelatedField(
        queryset=Destination.objects.all()
    )
    day_number = serializers.IntegerField(min_value=1)
    admission_price = serializers.DecimalField(
        max_digits=10, decimal_places=2,
        min_value=0
    )


class PackageQuoteSerializer(serializers.Serializer):
    package = serializers.PrimaryKeyRelatedField(
        queryset=TravelPackage.objects.filter(is_active=True),
        required=False,
        allow_null=True
    )

    start_date = serializers.DateField()
    end_date = serializers.DateField()

    travelers = serializers.IntegerField(
        min_value=1, max_value=20
    )

    # Custom-package inputs
    hotel = serializers.PrimaryKeyRelatedField(
        queryset=Hotel.objects.all(),
        required=False, allow_null=True
    )

    transportation = serializers.PrimaryKeyRelatedField(
        queryset=Transportation.objects.all(),
        required=False, allow_null=True
    )

    tour_guide = serializers.PrimaryKeyRelatedField(
        queryset=TourGuide.objects.filter(is_active=True),
        required=False, allow_null=True
    )

    destinations = QuoteDestinationSerializer(
        many=True, required=False
    )

    def validate(self, attrs):
        if attrs["end_date"] < attrs["start_date"]:
            raise serializers.ValidationError(
                "End date must not precede start date."
            )

        if attrs.get("package") is None:
            if not any([
                attrs.get("hotel"),
                attrs.get("transportation"),
                attrs.get("tour_guide"),
                attrs.get("destinations")
            ]):
                raise serializers.ValidationError(
                    "Choose at least one service."
                )

        else:
            forbidden = [
                "hotel", "transportation",
                "tour_guide", "destinations"
            ]

            if any(key in attrs for key in forbidden):
                raise serializers.ValidationError(
                    "Predefined packages cannot override "
                    "their selected services."
                )

        return attrs


class PackageOrderSerializer(serializers.ModelSerializer):
    class Meta:
        model = PackageOrder
        fields = [
            "id", "package", "package_type",
            "start_date", "end_date", "travelers",
            "hotel", "transportation", "tour_guide",
            "itinerary_snapshot", "price_breakdown",
            "total_price", "status", "created_at"
        ]
        read_only_fields = fields
