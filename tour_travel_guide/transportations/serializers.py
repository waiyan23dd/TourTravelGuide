from rest_framework import serializers
from locations.models import Location
from locations.serializers import LocationReadSerializer
from .models import *


class TransportationReadSerializer(serializers.ModelSerializer):
    """Used for GET requests: Returns nested Location and type display name."""
    location = LocationReadSerializer(read_only=True)
    type_display = serializers.CharField(source='get_type_display', read_only=True)

    class Meta:
        model = Transportation
        fields = [
            'id',
            'type',
            'type_display',
            'location',
            'price',
            'description',
        ]


class TransportationWriteSerializer(serializers.ModelSerializer):
    """Used for POST, PUT, PATCH requests: Accepts Location ID."""
    location = serializers.PrimaryKeyRelatedField(queryset=Location.objects.all())

    class Meta:
        model = Transportation
        fields = [
            'id',
            'type',
            'location',
            'price',
            'description',
        ]
        
class TransportationMethodSerializer(serializers.ModelSerializer):

    class Meta:
        model = TransportationMethod
        fields = [
            "id",
            "code",
            "name",
            "routing_profile",
            "fare_basis",
            "vehicle_capacity",
            "is_active",
            "sort_order"
        ]


class TransportationFareSerializer(serializers.ModelSerializer):

    method_name = serializers.CharField(
        source="method.name",
        read_only=True
    )

    method_code = serializers.CharField(
        source="method.code",
        read_only=True
    )

    from_name = serializers.SerializerMethodField()

    to_name = serializers.CharField(
        source="to_destination.name",
        read_only=True
    )

    class Meta:
        model = TransportationFare
        fields = [
            "id",
            "method",
            "method_code",
            "method_name",
            "from_destination",
            "from_name",
            "origin_label",
            "to_destination",
            "to_name",
            "fare_min",
            "fare_max",
            "currency",
            "duration_min",
            "duration_max",
            "frequency",
            "source_note",
            "is_active"
        ]

    def get_from_name(self, obj):
        if obj.from_destination:
            return obj.from_destination.name
        return obj.origin_label
