from rest_framework import serializers
from locations.models import Location
from locations.serializers import LocationReadSerializer  # Assuming LocationSerializer exists
from .models import (
    Category,
    Season,
    Destination,
    DestinationTag,
    DestinationOccurrence,
    DestinationImage,
    Event,
    DestinationAdmissionPrice
)
class DestinationAdmissionPriceSerializer(serializers.ModelSerializer):
    class Meta:
        model = DestinationAdmissionPrice
        fields = ['id', 'price_per_person']
class QuoteDestinationSerializer(serializers.Serializer):
    destination = serializers.PrimaryKeyRelatedField(
        queryset=Destination.objects.all()
    )
    day_number = serializers.IntegerField(min_value=1)
class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = '__all__'


class SeasonSerializer(serializers.ModelSerializer):
    class Meta:
        model = Season
        fields = '__all__'


class DestinationImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = DestinationImage
        fields = ['id', 'destination', 'image']


class MultiImageUploadSerializer(serializers.Serializer):
    destination = serializers.IntegerField(required=True)
    images = serializers.ListField(
        child=serializers.ImageField(max_length=1000000, allow_empty_file=False, use_url=False),
        write_only=True
    )

class EventSerializer(serializers.ModelSerializer):
    """Used for POST, PUT, DELETE operations on Events"""
    class Meta:
        model = Event
        fields = '__all__'


class EventDetailSerializer(serializers.ModelSerializer):
    """Used for GET operations on Events with nested Destination name"""
    destination_name = serializers.ReadOnlyField(source='destination.name')

    class Meta:
        model = Event
        fields = ['id', 'name', 'description', 'datetime', 'destination', 'destination_name']


class DestinationReadSerializer(serializers.ModelSerializer):
    """
    Used for GET requests:
    Returns full nested objects for location, categories, seasons, and images.
    """
    location = LocationReadSerializer(read_only=True)
    categories = CategorySerializer(many=True, read_only=True)
    seasons = SeasonSerializer(many=True, read_only=True)
    images = DestinationImageSerializer(many=True, read_only=True)
    events = EventSerializer(many=True, read_only=True)
    admission_fee = DestinationAdmissionPriceSerializer(
        source='admission_pricing',
        read_only=True
    )
    class Meta:
        model = Destination
        fields = [
            'id',
            'name',
            'description',
            'opening_time',
            'closing_time',
            'working_days',
            'location',
            'categories',
            'seasons',
            'images',
            'events',
            'url',
            'latitude',
            'longitude',
            'visit_duration',
            'admission_fee'
        ]


class DestinationWriteSerializer(serializers.ModelSerializer):
    """
    Used for POST (Create) & PUT/PATCH (Update) requests:
    Accepts Primary Keys (IDs) for foreign keys and ManyToMany fields.
    """
    location = serializers.PrimaryKeyRelatedField(queryset=Location.objects.all())
    categories = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(), many=True, required=False
    )
    seasons = serializers.PrimaryKeyRelatedField(
        queryset=Season.objects.all(), many=True, required=False
    )

    class Meta:
        model = Destination
        fields = [
            'id',
            'name',
            'description',
            'opening_time',
            'closing_time',
            'working_days',
            'location',
            'categories',
            'seasons',
            'url',
            'latitude',
            'longitude',
            'visit_duration',
        ]

    def create(self, validated_data):
        categories = validated_data.pop('categories', [])
        seasons = validated_data.pop('seasons', [])
        destination = Destination.objects.create(**validated_data)
        
        # Set ManyToMany relations via through tables
        destination.categories.set(categories)
        destination.seasons.set(seasons)
        return destination

    def update(self, instance, validated_data):
        categories = validated_data.pop('categories', None)
        seasons = validated_data.pop('seasons', None)

        # Update basic fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        # Update ManyToMany relations if provided
        if categories is not None:
            instance.categories.set(categories)
        if seasons is not None:
            instance.seasons.set(seasons)

        return instance
    

class DestinationTagSerializer(serializers.ModelSerializer):
    class Meta:
        model = DestinationTag
        fields = '__all__'


class DestinationOccurrenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = DestinationOccurrence
        fields = '__all__'