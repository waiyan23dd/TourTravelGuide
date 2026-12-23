from django.urls import path
from .views import (
    ItineraryGenerateView,
    PlannerCatalogueView,
    ItineraryPlanListView,
    ItineraryPlanDetailView,
    ManualItineraryCreateView,
    RoutePreviewView,
    RouteOptimizeView,
    RouteMatrixView,
    NearestRoadView,
)

urlpatterns = [
    path("catalogue/", PlannerCatalogueView.as_view(), name="planner-catalogue"),
    path("generate/", ItineraryGenerateView.as_view(), name="database-planner-generate"),
    path("manual/", ManualItineraryCreateView.as_view(), name="ai-planner-manual"),
    path("routing/route/", RoutePreviewView.as_view(), name="ai-planner-route"),
    path("routing/optimize/", RouteOptimizeView.as_view(), name="ai-planner-optimize"),
    path("routing/matrix/", RouteMatrixView.as_view(), name="ai-planner-matrix"),
    path("routing/nearest/", NearestRoadView.as_view(), name="ai-planner-nearest"),
    path("plans/", ItineraryPlanListView.as_view(), name="ai-planner-plans"),
    path("plans/<int:pk>/", ItineraryPlanDetailView.as_view(), name="ai-planner-plan-detail"),
]
