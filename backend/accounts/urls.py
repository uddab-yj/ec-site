from django.urls import path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from .views import AddressViewSet, LoginView, MeView, RegisterView

router = DefaultRouter()
router.register(r"users/me/addresses", AddressViewSet, basename="address")

urlpatterns = [
    path("auth/register", RegisterView.as_view(), name="register"),
    path("auth/login", LoginView.as_view(), name="login"),
    path("auth/token/refresh", TokenRefreshView.as_view(), name="token_refresh"),
    path("users/me", MeView.as_view(), name="me"),
] + router.urls
