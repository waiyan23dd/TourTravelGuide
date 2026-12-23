from datetime import timedelta

from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import serializers
from django.contrib.auth import get_user_model
from hotels.models import HotelAvailableRoom
from hotels.serializers import HotelReadSerializer, HotelAvailableRoomDetailSerializer
from transportations.models import Transportation
from transportations.serializers import TransportationReadSerializer
from django.db import transaction
from .services.email_service import send_booking_confirmation_email
from .models import Booking, BookingDetail, TransportationReservation

User = get_user_model()


class UserMinimalSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "email", "nickname"]


class BookingDetailReadSerializer(serializers.ModelSerializer):
    hotel_available_room = HotelAvailableRoomDetailSerializer(read_only=True)

    class Meta:
        model = BookingDetail
        fields = ["id", "hotel_available_room"]


class BookingReadSerializer(serializers.ModelSerializer):
    user = UserMinimalSerializer(read_only=True)
    hotel = HotelReadSerializer(read_only=True)
    booking_details = BookingDetailReadSerializer(
        source="bookingdetail",
        many=True,
        read_only=True,
    )

    class Meta:
        model = Booking
        fields = [
            "id",
            "user",
            "hotel",
            "reservation_date",
            "duration",
            "rooms",
            "total",
            'status',
            "booking_details",
        ]

class BookingWriteSerializer(serializers.ModelSerializer):
    hotel_available_room = serializers.PrimaryKeyRelatedField(
        queryset=HotelAvailableRoom.objects.select_related("hotel", "room_type"),
        write_only=True,
    )

    class Meta:
        model = Booking
        fields = [
            "id",
            "hotel",
            "hotel_available_room",
            "reservation_date",
            "duration",
            "rooms",
        ]
        read_only_fields = ["id"]

    def validate(self, attrs):
        hotel = attrs.get("hotel", getattr(self.instance, "hotel", None))
        selected_room = attrs.get("hotel_available_room")

        if selected_room is None and self.instance:
            detail = self.instance.bookingdetail.select_related(
                "hotel_available_room"
            ).first()
            selected_room = detail.hotel_available_room if detail else None

        if selected_room is None:
            raise serializers.ValidationError({
                "hotel_available_room": "Select a room type."
            })

        if hotel and selected_room.hotel_id != hotel.id:
            raise serializers.ValidationError({
                "hotel_available_room": "This room type belongs to a different hotel."
            })

        rooms = attrs.get("rooms", getattr(self.instance, "rooms", 1))
        duration = attrs.get("duration", getattr(self.instance, "duration", 1))

        if rooms < 1:
            raise serializers.ValidationError({
                "rooms": "Book at least one room."
            })

        if duration < 1:
            raise serializers.ValidationError({
                "duration": "Duration must be at least one day."
            })

        if selected_room.status != "AVAILABLE":
            raise serializers.ValidationError({
                "hotel_available_room": "This room type is not available."
            })

        attrs["hotel_available_room"] = selected_room
        return attrs

    @staticmethod
    def _checkout_date(start_date, duration):
        # A 1-day booking starting on Dec 10 checks out on Dec 11.
        return start_date + timedelta(days=duration)

    @staticmethod
    def _overlapping_booked_count(room, start_date, duration, exclude_booking_id=None):
        requested_checkout = BookingWriteSerializer._checkout_date(
            start_date, duration
        )

        details = BookingDetail.objects.filter(
    hotel_available_room=room,
    booking__reservation_date__lt=requested_checkout,
).exclude(
    booking__status=Booking.BookingStatus.CANCELLED
).select_related("booking")

        if exclude_booking_id is not None:
            details = details.exclude(booking_id=exclude_booking_id)

        booked_rooms = 0

        for detail in details:
            booking = detail.booking
            existing_checkout = BookingWriteSerializer._checkout_date(
                booking.reservation_date,
                booking.duration,
            )

            # Existing stay overlaps if it checks out after requested check-in.
            if existing_checkout > start_date:
                booked_rooms += booking.rooms

        return booked_rooms

    @classmethod
    def _check_inventory(cls, room, start_date, duration, requested_rooms,
                         exclude_booking_id=None):
        if room.status != "AVAILABLE":
            raise serializers.ValidationError({
                "hotel_available_room": "This room type is not available."
            })

        already_booked = cls._overlapping_booked_count(
            room=room,
            start_date=start_date,
            duration=duration,
            exclude_booking_id=exclude_booking_id,
        )

        remaining = room.total - already_booked

        if requested_rooms > remaining:
            raise serializers.ValidationError({
                "rooms": (
                    f"Only {max(remaining, 0)} room(s) remain available "
                    "for the selected dates."
                )
            })

    @transaction.atomic
    def create(self, validated_data):
        room = validated_data.pop("hotel_available_room")

        # Lock the inventory row so concurrent booking requests serialize.
        room = HotelAvailableRoom.objects.select_for_update().get(pk=room.pk)

        self._check_inventory(
            room=room,
            start_date=validated_data["reservation_date"],
            duration=validated_data["duration"],
            requested_rooms=validated_data.get("rooms", 1),
        )

        validated_data["total"] = (
            room.price
            * validated_data.get("rooms", 1)
            * validated_data["duration"]
        )

        booking = Booking.objects.create(**validated_data)
        BookingDetail.objects.create(
            booking=booking,
            hotel_available_room=room,
        )
        
        #  Email Service
        with transaction.atomic():
            transaction.on_commit(
                lambda: send_booking_confirmation_email(booking)
            )

        return booking

    @transaction.atomic
    def update(self, instance, validated_data):
        new_room = validated_data.pop("hotel_available_room", None)

        current_detail = instance.bookingdetail.select_related(
            "hotel_available_room"
        ).first()
        current_room = (
            current_detail.hotel_available_room if current_detail else None
        )
        selected_room = new_room or current_room

        if selected_room is None:
            raise serializers.ValidationError({
                "hotel_available_room": "Select a room type."
            })

        # Lock old and new inventory rows in a consistent order.
        room_ids = {selected_room.pk}
        if current_room:
            room_ids.add(current_room.pk)

        locked_rooms = {
            room.pk: room
            for room in HotelAvailableRoom.objects
                .select_for_update()
                .filter(pk__in=room_ids)
                .order_by("pk")
        }
        selected_room = locked_rooms[selected_room.pk]

        for field, value in validated_data.items():
            setattr(instance, field, value)

        if selected_room.hotel_id != instance.hotel_id:
            raise serializers.ValidationError({
                "hotel_available_room": "This room type belongs to a different hotel."
            })

        self._check_inventory(
            room=selected_room,
            start_date=instance.reservation_date,
            duration=instance.duration,
            requested_rooms=instance.rooms,
            exclude_booking_id=instance.pk,
        )

        instance.total = (
            selected_room.price * instance.rooms * instance.duration
        )
        instance.save()

        # Keep one detail row for this booking.
        instance.bookingdetail.all().delete()
        BookingDetail.objects.create(
            booking=instance,
            hotel_available_room=selected_room,
        )

        return instance
    
class TransportationReservationReadSerializer(serializers.ModelSerializer):
    user = UserMinimalSerializer(read_only=True)
    transportation = TransportationReadSerializer(read_only=True)

    class Meta:
        model = TransportationReservation
        fields = ["id", "user", "transportation", "start_date", "end_date"]


class TransportationReservationWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = TransportationReservation
        fields = ["id", "transportation", "start_date", "end_date"]
        read_only_fields = ["id"]

    def validate(self, attrs):
        start = attrs.get("start_date", getattr(self.instance, "start_date", None))
        end = attrs.get("end_date", getattr(self.instance, "end_date", None))

        if start and end and end < start:
            raise serializers.ValidationError({
                "end_date": "End date must not precede start date."
            })

        return attrs