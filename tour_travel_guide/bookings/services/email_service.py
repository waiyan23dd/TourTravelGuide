
from django.core.mail import send_mail
from django.conf import settings
from datetime import timedelta

def send_booking_confirmation_email(booking):
    user = booking.user
    hotel = booking.hotel
    check_in = booking.reservation_date
    check_out = check_in + timedelta(days=booking.duration)
    subject = "Your TOTrip Hotel Booking is Confirmed!"

    message = f"""
                Hello {user.first_name},

                Your hotel booking has been successfully completed!

                Booking Details
                -------------------------
                Hotel: {hotel.name}
                Check-in: {check_in}
                Check-out: {check_out}
                Duration: {booking.duration} days
                Rooms: {booking.rooms}
                Total Price: {booking.total}

                Thank you for booking with TOTrip!

                Best regards,
                TOTrip Team
                """

    send_mail(
        subject=subject,
        message=message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )
