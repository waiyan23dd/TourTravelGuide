from rest_framework import serializers

from locations.models import Location
from locations.serializers import LocationReadSerializer

from .models import (
    RoomType,
    Hotel,
    HotelAvailableRoom,
    HotelImage,
    ContactInfo,
)


class RoomTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = RoomType
        fields = '__all__'


class HotelImageSerializer(serializers.ModelSerializer):
    image = serializers.ImageField(use_url=True)

    class Meta:
        model = HotelImage
        fields = ['id', 'hotel', 'image']


class MultiHotelImageUploadSerializer(serializers.Serializer):
    hotel = serializers.IntegerField(required=True)

    images = serializers.ListField(
        child=serializers.ImageField(
            allow_empty_file=False,
            use_url=True
        ),
        write_only=True
    )


class HotelAvailableRoomSerializer(serializers.ModelSerializer):
    class Meta:
        model = HotelAvailableRoom
        fields = '__all__'


class HotelAvailableRoomDetailSerializer(serializers.ModelSerializer):
    room_type_name = serializers.ReadOnlyField(
        source='room_type.name'
    )

    class Meta:
        model = HotelAvailableRoom
        fields = [
            'id',
            'hotel',
            'room_type',
            'room_type_name',
            'status',
            'total',
            'price'
        ]


class ContactInfoSerializer(serializers.ModelSerializer):
    type_display = serializers.CharField(
        source='get_type_display',
        read_only=True
    )

    class Meta:
        model = ContactInfo
        fields = [
            'id',
            'hotel',
            'type',
            'type_display',
            'info'
        ]


class HotelReadSerializer(serializers.ModelSerializer):
    """
    GET:
    Returns complete hotel information, including GPS coordinates.
    """

    location = LocationReadSerializer(read_only=True)

    available_rooms = HotelAvailableRoomDetailSerializer(
        many=True,
        read_only=True
    )

    images = HotelImageSerializer(
        many=True,
        read_only=True
    )

    contact_infos = ContactInfoSerializer(
        many=True,
        read_only=True
    )

    class Meta:
        model = Hotel

        fields = [
            'id',
            'name',
            'location',
            'description',

            # GPS information
            'gps_url',
            'latitude',
            'longitude',

            'available_rooms',
            'images',
            'contact_infos',
        ]


class HotelWriteSerializer(serializers.ModelSerializer):
    """
    POST, PUT, PATCH:
    Accepts location ID and GPS information.
    """

    location = serializers.PrimaryKeyRelatedField(
        queryset=Location.objects.all()
    )

    class Meta:
        model = Hotel

        fields = [
            'id',
            'name',
            'location',
            'description',

            # GPS information
            'gps_url',
            'latitude',
            'longitude',
        ]