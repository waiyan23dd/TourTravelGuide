from rest_framework import status
from rest_framework.decorators import api_view, permission_classes,parser_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from django.contrib.auth import get_user_model
from rest_framework.permissions import IsAdminUser
from rest_framework.decorators import throttle_classes

from .serializers import MyProfileSerializer
from rest_framework.parsers import (
    MultiPartParser,
    FormParser,
    JSONParser,
)
from .throttles import (
    PasswordResetIPThrottle,
    PasswordResetEmailThrottle,
    PasswordChangeUserThrottle,
)
from .serializers import (
    EmailLoginSerializer,
    RegisterSerializer,
    UserSerializer,
    AdminEmailLoginSerializer
)
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction

from .models import PasswordOTP
from .serializers import (
    PasswordResetRequestSerializer,
    PasswordResetConfirmSerializer,
    PasswordChangeConfirmSerializer,
)

from .services.password_serivce import create_password_otp, verify_password_otp
User = get_user_model()


# ==========================================
# User Views (Secured with Permissions)
# ==========================================

@api_view(['GET'])
@permission_classes([IsAdminUser])
def user_list_create(request):
    """Only authenticated users can list user accounts."""
    users = User.objects.all()
    serializer = UserSerializer(users, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(["GET", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
def user_detail(request, pk):

    try:
        user = User.objects.get(pk=pk)
    except User.DoesNotExist:
        return Response(
            {"detail": "User not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    if request.user != user and not request.user.is_staff:
        return Response(
            {"detail": "Permission denied."},
            status=status.HTTP_403_FORBIDDEN
        )

    if request.method == "GET":
        serializer = UserSerializer(user)
        return Response(serializer.data)

    elif request.method == "PUT":
        serializer = UserSerializer(
            user,
            data=request.data,
            partial=True
        )

        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(serializer.data)

    elif request.method == "DELETE":
        user.delete()

        return Response(
            status=status.HTTP_204_NO_CONTENT
        )

# ==========================================
# Authentication Views (Publicly Accessible)
# ==========================================

@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])
def login(request):
    serializer = EmailLoginSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.validated_data['user']
        access = serializer.validated_data['access']
        refresh = serializer.validated_data['refresh']
        return Response({
            'user': UserSerializer(user).data,
            'access': access,
            'refresh': refresh
        }, status=status.HTTP_200_OK)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)



@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])
@parser_classes([
    MultiPartParser,
    FormParser,
    JSONParser,
])
def my_profile(request):

    if request.method == "GET":

        serializer = MyProfileSerializer(
            request.user,
            context={"request": request}
        )

        return Response(serializer.data)

    serializer = MyProfileSerializer(
        request.user,
        data=request.data,
        partial=True,
        context={"request": request}
    )

    serializer.is_valid(raise_exception=True)
    serializer.save()

    return Response(serializer.data)

@api_view(["POST"])
@permission_classes([AllowAny])
def admin_login(request):
    """Issue JWTs only to active users with ADMIN role and is_staff enabled."""
    serializer = AdminEmailLoginSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data
    return Response(
        {
            "user": UserSerializer(data["user"]).data,
            "access": data["access"],
            "refresh": data["refresh"],
        },
        status=status.HTTP_200_OK,
    )


## Password Reset Section

@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([
    PasswordResetIPThrottle,
    PasswordResetEmailThrottle,
])
def request_password_reset_otp(request):

    serializer = PasswordResetRequestSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    email = serializer.validated_data["email"]

    user = User.objects.filter(email__iexact=email).first()

    # Do not reveal whether the email exists.
    if user and user.is_active:
        try:
            create_password_otp(
                user,
                PasswordOTP.Purpose.RESET
            )
        except Exception:
            return Response(
                {"detail": "Unable to send OTP. Please try again later."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    return Response({
        "detail": "If an account exists with this email, an OTP has been sent."
    }, status=status.HTTP_200_OK)
    
@api_view(["POST"])
@permission_classes([AllowAny])
def confirm_password_reset(request):

    serializer = PasswordResetConfirmSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    email = serializer.validated_data["email"]
    otp = serializer.validated_data["otp"]
    new_password = serializer.validated_data["new_password"]

    user = User.objects.filter(email__iexact=email).first()

    if not user or not user.is_active:
        return Response(
            {"detail": "Invalid email or OTP."},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Validate against this particular user's attributes.
    try:
        validate_password(new_password, user=user)
    except DjangoValidationError as error:
        return Response(
            {"new_password": error.messages},
            status=status.HTTP_400_BAD_REQUEST
        )

    valid, error_message = verify_password_otp(
        user,
        PasswordOTP.Purpose.RESET,
        otp
    )

    if not valid:
        return Response(
            {"detail": error_message},
            status=status.HTTP_400_BAD_REQUEST
        )

    user.set_password(new_password)
    user.save(update_fields=["password"])

    return Response({
        "detail": "Your password has been reset successfully. Please log in again."
    }, status=status.HTTP_200_OK)
    
@api_view(["POST"])
@permission_classes([IsAuthenticated])
@throttle_classes([PasswordChangeUserThrottle])
def request_password_change_otp(request):

    user = request.user

    if not user.email:
        return Response(
            {"detail": "Your account does not have an email address."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        create_password_otp(
            user,
            PasswordOTP.Purpose.CHANGE
        )
    except Exception:
        return Response(
            {"detail": "Unable to send OTP. Please try again later."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

    return Response({
        "detail": "A password change OTP has been sent to your registered email."
    }, status=status.HTTP_200_OK)
    
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def confirm_password_change(request):

    serializer = PasswordChangeConfirmSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    user = request.user

    otp = serializer.validated_data["otp"]
    current_password = serializer.validated_data["current_password"]
    new_password = serializer.validated_data["new_password"]

    # Verify current password first.
    if not user.check_password(current_password):
        return Response(
            {"current_password": "Current password is incorrect."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        validate_password(new_password, user=user)
    except DjangoValidationError as error:
        return Response(
            {"new_password": error.messages},
            status=status.HTTP_400_BAD_REQUEST
        )

    valid, error_message = verify_password_otp(
        user,
        PasswordOTP.Purpose.CHANGE,
        otp
    )

    if not valid:
        return Response(
            {"detail": error_message},
            status=status.HTTP_400_BAD_REQUEST
        )

    user.set_password(new_password)
    user.save(update_fields=["password"])

    return Response({
        "detail": "Your password has been changed successfully. Please log in again."
    }, status=status.HTTP_200_OK)