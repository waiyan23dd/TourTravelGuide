from django.contrib.auth.models import AbstractUser
from django.db import models
from django.conf import settings
from django.db import models


class PasswordOTP(models.Model):

    class Purpose(models.TextChoices):
        RESET = "RESET", "Password Reset"
        CHANGE = "CHANGE", "Password Change"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="password_otps"
    )

    purpose = models.CharField(
        max_length=10,
        choices=Purpose.choices
    )

    otp_hash = models.CharField(max_length=128)

    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()

    attempts = models.PositiveSmallIntegerField(default=0)
    is_used = models.BooleanField(default=False)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user", "purpose", "is_used"]),
        ]

    def __str__(self):
        return f"{self.user.email} - {self.purpose}"

class User(AbstractUser):
    class GenderChoices(models.TextChoices):
        MALE = 'MALE', 'Male'
        FEMALE = 'FEMALE', 'Female'
        OTHER = 'OTHER', 'Other'
        
    class RoleChoices(models.TextChoices):
        USER = "USER", "User"
        ADMIN = "ADMIN", "Administrator"

    # Make email unique to prevent login collision issues
    email = models.EmailField(unique=True, blank=False, null=False)
    nickname = models.CharField(max_length=50, blank=True, null=True)
    phonenumber = models.CharField(max_length=20, blank=True, null=True)
    gender = models.CharField(
        max_length=10, choices=GenderChoices.choices, blank=True, null=True
    )
    role = models.CharField(
        max_length=20,
        choices=RoleChoices.choices,
        default=RoleChoices.USER
    )
    bio = models.TextField(blank=True, null=True)
    profile_image = models.ImageField(
    upload_to="profile_images/",
    blank=True,
    null=True
)

    def __str__(self):
        return self.username