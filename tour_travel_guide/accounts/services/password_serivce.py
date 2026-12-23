import secrets

from datetime import timedelta

from django.contrib.auth.hashers import make_password, check_password
from django.db import transaction
from django.utils import timezone

from ..models import PasswordOTP
from .email_service import send_password_otp


OTP_EXPIRY_MINUTES = 10
OTP_MAX_ATTEMPTS = 5


def generate_otp():
    return f"{secrets.randbelow(1000000):06d}"


def create_password_otp(user, purpose):
    otp = generate_otp()

    with transaction.atomic():

        # Invalidate previous unused OTPs for this purpose.
        PasswordOTP.objects.filter(
            user=user,
            purpose=purpose,
            is_used=False
        ).update(is_used=True)

        PasswordOTP.objects.create(
            user=user,
            purpose=purpose,
            otp_hash=make_password(otp),
            expires_at=timezone.now() + timedelta(
                minutes=OTP_EXPIRY_MINUTES
            )
        )

    # Send only after the OTP record has been committed.
    send_password_otp(user, otp, purpose)

    return True


def verify_password_otp(user, purpose, otp):
    with transaction.atomic():

        otp_record = (
            PasswordOTP.objects
            .select_for_update()
            .filter(
                user=user,
                purpose=purpose,
                is_used=False
            )
            .order_by("-created_at")
            .first()
        )

        if not otp_record:
            return False, "Invalid or expired OTP."

        if timezone.now() > otp_record.expires_at:
            otp_record.is_used = True
            otp_record.save(update_fields=["is_used"])
            return False, "OTP has expired. Please request a new one."

        if otp_record.attempts >= OTP_MAX_ATTEMPTS:
            otp_record.is_used = True
            otp_record.save(update_fields=["is_used"])
            return False, "Maximum OTP attempts exceeded. Request a new OTP."

        if not check_password(otp, otp_record.otp_hash):
            otp_record.attempts += 1

            if otp_record.attempts >= OTP_MAX_ATTEMPTS:
                otp_record.is_used = True

            otp_record.save(
                update_fields=["attempts", "is_used"]
            )

            return False, "Invalid OTP."

        otp_record.is_used = True
        otp_record.save(update_fields=["is_used"])

        return True, None