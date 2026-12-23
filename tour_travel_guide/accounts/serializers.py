from django.contrib.auth import get_user_model, authenticate
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth.password_validation import (validate_password)
from django.db import transaction
from .services.email_service import send_registration_email
from django.contrib.auth.password_validation import validate_password
from django.utils import timezone
from .models import User

User = get_user_model()



class MyProfileSerializer(serializers.ModelSerializer):

    days_on_site = serializers.SerializerMethodField()

    class Meta:
        model = User

        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "phonenumber",
            "bio",
            "profile_image",
            "gender",
            "role",
            "date_joined",
            "days_on_site",
        ]

        read_only_fields = [
            "id",
            "username",
            "email",
            "gender",
            "role",
            "date_joined",
            "days_on_site",
        ]

    def get_days_on_site(self, obj):
        today = timezone.now().date()
        joined = obj.date_joined.date()

        return max(0, (today - joined).days)

    def validate_profile_image(self, image):
        if image.size > 5 * 1024 * 1024:
            raise serializers.ValidationError(
                "Image size cannot exceed 5 MB."
            )

        return image
class UserSerializer(serializers.ModelSerializer):
    """
        Used for reading user data and updating existing user records.
    """
    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name',
            'phonenumber', 'gender', 'role', 'bio', 'profile_image'
        ]
        read_only_fields = ['id', 'username','role']


class RegisterSerializer(serializers.ModelSerializer):
    """
    Used for creating (registering) new users with password hashing.
    """
    password = serializers.CharField(write_only=True, validators=[validate_password])

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'password', 'first_name', 'last_name',
            'phonenumber', 'gender',  'bio', 'profile_image'
        ]

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value

    def create(self, validated_data):
        password = validated_data.pop('password')
        
        user = User.objects.create_user(password=password, 
                                        role="USER",
                                        **validated_data)
        transaction.on_commit(
                    lambda: send_registration_email(user)
                )
        return user


class EmailLoginSerializer(serializers.Serializer):
    """
    Used for user authentication securely via email.
    """
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        email = attrs.get('email')
        password = attrs.get('password')

        # Safely find user by email
        user = User.objects.filter(email=email).first()
        if not user:
            raise serializers.ValidationError({"detail": "Invalid email or password."})

        # Authenticate using the username associated with that email
        authenticated_user = authenticate(username=user.username, password=password)

        if not authenticated_user:
            raise serializers.ValidationError({"detail": "Invalid email or password."})

        if not authenticated_user.is_active:
            raise serializers.ValidationError({"detail": "User account is disabled."})

        refresh = RefreshToken.for_user(authenticated_user)

        return {
            'user': authenticated_user,
            'access': str(refresh.access_token),
            'refresh': str(refresh)
        }
        
class AdminEmailLoginSerializer(serializers.Serializer):
    """Authenticate an administrator without allowing normal-user login."""
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        email = attrs["email"].strip()
        password = attrs["password"]

        user = User.objects.filter(email__iexact=email).first()
        if not user:
            raise serializers.ValidationError({"detail": "Invalid email or password."})

        authenticated_user = authenticate(
            username=user.username,
            password=password,
        )
        if not authenticated_user:
            raise serializers.ValidationError({"detail": "Invalid email or password."})

        if not authenticated_user.is_active:
            raise serializers.ValidationError({"detail": "This account is disabled."})

        # Check both the application's role and Django's staff permission.
        # Existing admin-only APIs use DRF IsAdminUser (is_staff).
        if (
            str(authenticated_user.role).upper() != "ADMIN"
            or not authenticated_user.is_staff
        ):
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("This account does not have administrator access.")

        refresh = RefreshToken.for_user(authenticated_user)
        return {
            "user": authenticated_user,
            "access": str(refresh.access_token),
            "refresh": str(refresh),
        }


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    email = serializers.EmailField()
    otp = serializers.CharField(
        min_length=6,
        max_length=6
    )
    new_password = serializers.CharField(
        write_only=True,
        validators=[validate_password]
    )
    confirm_password = serializers.CharField(
        write_only=True
    )

    def validate(self, attrs):
        if attrs["new_password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({
                "confirm_password": "Passwords do not match."
            })

        return attrs


class PasswordChangeConfirmSerializer(serializers.Serializer):
    otp = serializers.CharField(
        min_length=6,
        max_length=6
    )
    current_password = serializers.CharField(
        write_only=True
    )
    new_password = serializers.CharField(
        write_only=True,
        validators=[validate_password]
    )
    confirm_new_password = serializers.CharField(
        write_only=True
    )

    def validate(self, attrs):
        if attrs["new_password"] != attrs["confirm_new_password"]:
            raise serializers.ValidationError({
                "confirm_new_password": "New passwords do not match."
            })

        if attrs["current_password"] == attrs["new_password"]:
            raise serializers.ValidationError({
                "new_password": "New password must be different from current password."
            })

        return attrs