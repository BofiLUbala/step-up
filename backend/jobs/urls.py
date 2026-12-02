from rest_framework.routers import DefaultRouter

from .views import ApplicationViewSet, OfferViewSet

router = DefaultRouter()
router.register("offers", OfferViewSet, basename="offers")
router.register("applications", ApplicationViewSet, basename="applications")
urlpatterns = router.urls
