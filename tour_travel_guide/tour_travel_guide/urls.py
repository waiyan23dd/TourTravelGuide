"""
URL configuration for tour_travel_guide project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularSwaggerView,
    SpectacularRedocView,
)
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path(
    "api/schema/",
    SpectacularAPIView.as_view(),
    name="schema"
    ),

    path(
        "api/docs/",
        SpectacularSwaggerView.as_view(
            url_name="schema"
        ),
        name="swagger-ui"
    ),

    path(
        "api/redoc/",
        SpectacularRedocView.as_view(
            url_name="schema"
        ),
        name="redoc"
    ),
    path("api/", include("packages.urls")),
    path("api/", include("tour_guides.urls")),
    path('admin/', admin.site.urls),
    path('api/accounts/', include('accounts.urls')),
    path('', include('locations.urls')),
    path('', include('destinations.urls')),
    path('',include('hotels.urls')),
    path('', include('transportations.urls')),
    path('',  include('interactions.urls')),
    path('', include('bookings.urls')),
    path(
    "api/chatbot/",
    include("chatbot.urls")),
    path('api/ai-planner/',include("ai_planner.urls")),

    
]
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)