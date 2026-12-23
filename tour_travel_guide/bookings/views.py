from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from datetime import date, timedelta
from .models import Booking, TransportationReservation
from .serializers import (
    BookingReadSerializer,
    BookingWriteSerializer,
    TransportationReservationReadSerializer,
    TransportationReservationWriteSerializer,
)
from rest_framework.permissions import IsAdminUser
from hotels.models import HotelAvailableRoom
from .models import BookingDetail


@api_view(["GET"])
@permission_classes([AllowAny])
def room_availability(request, room_id):
    check_in_text = request.query_params.get("check_in")
    check_out_text = request.query_params.get("check_out")

    if not check_in_text or not check_out_text:
        return Response(
            {"detail": "Provide check_in and check_out dates (YYYY-MM-DD)."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        check_in = date.fromisoformat(check_in_text)
        check_out = date.fromisoformat(check_out_text)
    except ValueError:
        return Response(
            {"detail": "Dates must use YYYY-MM-DD format."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if check_out <= check_in:
        return Response(
            {"detail": "check_out must be after check_in."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    room = get_object_or_404(HotelAvailableRoom, pk=room_id)

    overlapping_details = BookingDetail.objects.filter(
    hotel_available_room=room,
    booking__reservation_date__lt=check_out,
).exclude(
    booking__status=Booking.BookingStatus.CANCELLED
).select_related("booking")

    booked = 0
    for detail in overlapping_details:
        booking = detail.booking
        existing_checkout = booking.reservation_date + timedelta(
            days=booking.duration
        )
        if existing_checkout > check_in:
            booked += booking.rooms

    remaining = max(room.total - booked, 0)

    return Response({
        "hotel_available_room": room.id,
        "check_in": check_in,
        "check_out": check_out,
        "total_rooms": room.total,
        "booked_rooms": booked,
        "remaining_rooms": remaining,
        "available": room.status == "AVAILABLE" and remaining > 0,
    })

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def booking_list_create(request):
    if request.method == "GET":
        bookings = (
            Booking.objects
            .filter(user=request.user)
            .select_related("user", "hotel", "hotel__location")
            .prefetch_related(
                "bookingdetail__hotel_available_room__room_type",
                "bookingdetail__hotel_available_room__hotel",
            )
        )
        return Response(BookingReadSerializer(bookings, many=True).data)

    serializer = BookingWriteSerializer(
    data=request.data,
    context={"request": request}
)
    serializer.is_valid(raise_exception=True)

    booking = serializer.save(user=request.user)
    return Response(
        BookingReadSerializer(booking).data,
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET", "PUT", "PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def booking_detail(request, pk):
    booking = get_object_or_404(
        Booking.objects
        .filter(user=request.user)
        .select_related("user", "hotel", "hotel__location")
        .prefetch_related(
            "bookingdetail__hotel_available_room__room_type",
            "bookingdetail__hotel_available_room__hotel",
        ),
        pk=pk,
    )

    if request.method == "GET":
        return Response(BookingReadSerializer(booking).data)

    if request.method in ["PUT", "PATCH"]:
        serializer = BookingWriteSerializer(
            booking,
            data=request.data,
            partial=(request.method == "PATCH"),
        )
        serializer.is_valid(raise_exception=True)
        updated_booking = serializer.save()
        return Response(BookingReadSerializer(updated_booking).data)

    booking.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


# Transportation reservation endpoints can remain as they are.
@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def transport_reservation_list_create(request):
    if request.method == "GET":
        reservations = TransportationReservation.objects.filter(
            user=request.user
        ).select_related("user", "transportation")
        return Response(
            TransportationReservationReadSerializer(
                reservations,
                many=True,
            ).data
        )

    serializer = TransportationReservationWriteSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    reservation = serializer.save(user=request.user)

    return Response(
        TransportationReservationReadSerializer(reservation).data,
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET", "PUT", "PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def transport_reservation_detail(request, pk):
    reservation = get_object_or_404(
        TransportationReservation.objects.filter(user=request.user),
        pk=pk,
    )

    if request.method == "GET":
        return Response(
            TransportationReservationReadSerializer(reservation).data
        )

    if request.method in ["PUT", "PATCH"]:
        serializer = TransportationReservationWriteSerializer(
            reservation,
            data=request.data,
            partial=(request.method == "PATCH"),
        )
        serializer.is_valid(raise_exception=True)
        reservation = serializer.save()
        return Response(
            TransportationReservationReadSerializer(reservation).data
        )

    reservation.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


# ==========================================
# Admin Booking Management
# ==========================================

@api_view(["GET"])
@permission_classes([IsAdminUser])
def admin_booking_list(request):

    bookings = (
        Booking.objects
        .select_related(
            "user",
            "hotel",
            "hotel__location",
        )
        .prefetch_related(
            "bookingdetail__hotel_available_room__room_type",
            "bookingdetail__hotel_available_room__hotel",
        )
        .order_by("-id")
    )

    serializer = BookingReadSerializer(
        bookings,
        many=True
    )

    return Response(serializer.data)


@api_view(["PATCH"])
@permission_classes([IsAdminUser])
def admin_booking_status_update(request, pk):

    booking = get_object_or_404(
        Booking.objects.select_related(
            "user",
            "hotel",
            "hotel__location",
        ),
        pk=pk
    )

    new_status = request.data.get("status")

    valid_statuses = [
        choice[0]
        for choice in Booking.BookingStatus.choices
    ]

    if new_status not in valid_statuses:
        return Response(
            {
                "status": [
                    "Invalid booking status.",
                    f"Choose one of: {', '.join(valid_statuses)}"
                ]
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    if booking.status == Booking.BookingStatus.CANCELLED:
        return Response(
            {
                "detail": "A cancelled booking cannot be modified."
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    booking.status = new_status
    booking.save(update_fields=["status"])

    serializer = BookingReadSerializer(booking)

    return Response(
        serializer.data,
        status=status.HTTP_200_OK
    )