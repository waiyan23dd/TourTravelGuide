
from django.core.mail import send_mail
from django.conf import settings


def send_registration_email(user):
    subject = "Welcome to TOTrip!"
    message = f"""
                Hello {user.first_name},

                Welcome to TOTrip!

                Your account has been successfully registered.

                You can now explore Tokyo and Okayama,
                discover hotels, and plan your next trip.

                Thank you for joining us!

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


def send_password_otp(user, otp, purpose):
    if purpose == "RESET":
        subject = "TOTrip - Password Reset OTP"
        heading = "Password Reset"
        message = (
            "You requested to reset your password."
        )
    else:
        subject = "Budget Bee - Password Change OTP"
        heading = "Password Change"
        message = (
            "You requested to change your account password."
        )

    email_message = f"""
Hello {user.first_name or user.username},

{message}

Your verification code is:

{otp}

This OTP will expire in 10 minutes.

If you did not request this action, please ignore this email.

Regards,
TOTrip Team
"""

    send_mail(
        subject=subject,
        message=email_message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False
    )