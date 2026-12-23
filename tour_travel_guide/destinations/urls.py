from django.urls import path
from . import views

urlpatterns = [
    # Destinations
    path('api/destinations/', views.destination_list_create, name='destination-list-create'),
    path('api/destinations/<int:pk>/', views.destination_detail, name='destination-detail'),

    # Categories
    path('api/categories/', views.category_list_create, name='category-list-create'),
    path('api/categories/<int:pk>/', views.category_detail, name='category-detail'),

    # Seasons
    path('api/seasons/', views.season_list_create, name='season-list-create'),
    path('api/seasons/<int:pk>/', views.season_detail, name='season-detail'),

    # Destination Images
    path('api/destination-images/', views.destination_image_list_create, name='destination-image-list-create'),
    path('api/destination-images/<int:pk>/', views.destination_image_detail, name='destination-image-detail'),

    # Events
    path('api/events/', views.event_list_create, name='event-list-create'),
    path('api/events/<int:pk>/', views.event_detail, name='event-detail'),

    # Destination Tags
    path('api/tags/', views.destination_tag_list_create, name='destination-tag-list-create'),
    path('api/tags/<int:pk>/', views.destination_tag_detail, name='destination-tag-detail'),

    # Destination Occurrences
    path('api/occurrences/', views.destination_occurrence_list_create, name='destination-occurrence-list-create'),
    path('api/occurrences/<int:pk>/', views.destination_occurrence_detail, name='destination-occurrence-detail'),
]