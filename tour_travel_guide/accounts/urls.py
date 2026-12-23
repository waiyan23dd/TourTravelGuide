from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from . import views

urlpatterns = [
    path(
    "users/",
    views.user_list_create,
    name="user-list"
    ),

    path(
        "users/<int:pk>/",
        views.user_detail,
        name="user-detail"
    ),
    path('register/', views.register, name='register'),
    path('login/', views.login, name='login'),
    path('admin-login/', views.admin_login, name='admin-login'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path("me/", views.my_profile, name="my-profile"),
     # Password reset - public
    path(
        "reset-password/send-otp/",
        views.request_password_reset_otp,
        name="password-reset-send-otp"
    ),
    path(
        "reset-password/confirm/",
        views.confirm_password_reset,
        name="password-reset-confirm"
    ),

    # Password change - authenticated
    path(
        "change-password/send-otp/",
        views.request_password_change_otp,
        name="password-change-send-otp"
    ),
    path(
        "change-password/confirm/",
        views.confirm_password_change,
        name="password-change-confirm"
    ),
]