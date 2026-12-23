from django.urls import path
from . import views

urlpatterns = [
    # Hotels
    path('api/hotels/', views.hotel_list_create, name='hotel-list-create'),
    path('api/hotels/<int:pk>/', views.hotel_detail, name='hotel-detail'),

    # Room Types
    path('api/room-types/', views.room_type_list_create, name='room-type-list-create'),
    path('api/room-types/<int:pk>/', views.room_type_detail, name='room-type-detail'),

    # Hotel Available Rooms
    path('api/hotel-available-rooms/', views.hotel_available_room_list_create, name='hotel-available-room-list-create'),
    path('api/hotel-available-rooms/<int:pk>/', views.hotel_available_room_detail, name='hotel-available-room-detail'),

    # Hotel Images
    path('api/hotel-images/', views.hotel_image_list_create, name='hotel-image-list-create'),
    path('api/hotel-images/<int:pk>/', views.hotel_image_detail, name='hotel-image-detail'),

    # Contact Info
    path('api/contact-info/', views.contact_info_list_create, name='contact-info-list-create'),
    path('api/contact-info/<int:pk>/', views.contact_info_detail, name='contact-info-detail'),
]