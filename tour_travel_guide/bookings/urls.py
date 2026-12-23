from django.urls import path
from . import views

urlpatterns = [
    # Hotel Bookings
    path('api/bookings/', views.booking_list_create, name='booking-list-create'),
    path('api/bookings/<int:pk>/', views.booking_detail, name='booking-detail'),
    path("api/hotel-rooms/<int:room_id>/availability/", views.room_availability, name="room-availability"),
    
    # Transportation Reservations
    path('api/transport-reservations/', views.transport_reservation_list_create, name='transport-reservation-list-create'),
    path('api/transport-reservations/<int:pk>/', views.transport_reservation_detail, name='transport-reservation-detail'),
    
     # Admin Booking Management
    path(
        'api/admin/bookings/',
        views.admin_booking_list,
        name='admin-booking-list'
    ),

    path(
        'api/admin/bookings/<int:pk>/status/',
        views.admin_booking_status_update,
        name='admin-booking-status-update'
    ),
]