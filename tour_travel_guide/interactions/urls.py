from django.urls import path
from . import views

urlpatterns = [
    # Destination Reviews
    path('api/reviews/', views.review_list_create, name='review-list-create'),
    path('api/reviews/<int:pk>/', views.review_detail, name='review-detail'),

    # Hotel Ratings
    path('api/hotel-ratings/', views.hotel_rating_list_create, name='hotel-rating-list-create'),
    path('api/hotel-ratings/<int:pk>/', views.hotel_rating_detail, name='hotel-rating-detail'),

    # Favorites
    path('api/favorites/', views.favorite_list_create, name='favorite-list-create'),
    path('api/favorites/<int:pk>/', views.favorite_detail, name='favorite-detail'),
]