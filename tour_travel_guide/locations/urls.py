from django.urls import path
from . import views

urlpatterns = [
    # Region Endpoints
    path('api/regions/', views.region_list_create, name='region-list-create'),
    path('api/regions/<int:pk>/', views.region_detail, name='region-detail'),

    # Location Endpoints
    path('api/locations/', views.location_list_create, name='location-list-create'),
    path('api/locations/<int:pk>/', views.location_detail, name='location-detail'),
]