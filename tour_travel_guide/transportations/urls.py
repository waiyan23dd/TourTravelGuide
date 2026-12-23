from django.urls import path
from . import views

urlpatterns = [
    path('api/transportations/', views.transportation_list_create, name='transportation-list-create'),
    path('api/transportations/<int:pk>/', views.transportation_detail, name='transportation-detail'),
    
path(
    "api/transportations/methods/",
    views.transportation_methods,
    name="transportation-methods"
),

path(
    "api/transportations/fares/",
    views.transportation_fares,
    name="transportation-fares"
),

]