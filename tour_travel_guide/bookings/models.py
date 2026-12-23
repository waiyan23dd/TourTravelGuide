from django.conf import settings
from django.db import models


class Booking(models.Model):

    class BookingStatus(models.TextChoices):
        PENDING = 'PENDING', 'Pending'
        CONFIRMED = 'CONFIRMED', 'Confirmed'
        CANCELLED = 'CANCELLED', 'Cancelled'
        COMPLETED = 'COMPLETED', 'Completed'

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='hotel_bookings'
    )

    hotel = models.ForeignKey(
        'hotels.Hotel',
        on_delete=models.CASCADE,
        related_name='bookings'
    )

    reservation_date = models.DateField()

    duration = models.PositiveIntegerField(
        help_text="Duration in days"
    )

    rooms = models.PositiveBigIntegerField(
        help_text='Room counts',
        default=1
    )

    total = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0
    )

    status = models.CharField(
        max_length=20,
        choices=BookingStatus.choices,
        default=BookingStatus.PENDING
    )

    def __str__(self):
        return f"Booking by {self.user.username} at {self.hotel.name}"


class BookingDetail(models.Model):
    booking = models.ForeignKey(
        Booking,
        on_delete=models.CASCADE,
        related_name='bookingdetail'
    )

    hotel_available_room = models.ForeignKey(
        'hotels.HotelAvailableRoom',
        on_delete=models.CASCADE,
        related_name='booking_detail'
    )


class TransportationReservation(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='transport_reservations'
    )

    transportation = models.ForeignKey(
        'transportations.Transportation',
        on_delete=models.CASCADE,
        related_name='reservations'
    )

    start_date = models.DateField()
    end_date = models.DateField()

    def __str__(self):
        return (
            f"Transport Reservation by {self.user.username} "
            f"({self.transportation.type})"
        )