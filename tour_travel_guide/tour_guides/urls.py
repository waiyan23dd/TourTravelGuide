
from rest_framework.routers import DefaultRouter
from .views import TourGuideViewSet, GuideUnavailableDateViewSet

router = DefaultRouter()
router.register("guides", TourGuideViewSet)
router.register("guide-unavailable-dates", GuideUnavailableDateViewSet)

urlpatterns = router.urls
