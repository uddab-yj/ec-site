from django.contrib.auth import get_user_model
from drf_spectacular.utils import extend_schema
from rest_framework import mixins, generics, permissions, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import Address
from .serializers import AdminUserSerializer, AddressSerializer, RegisterSerializer, UserSerializer
from .permissions import IsAdminRole

User = get_user_model()


class AdminUserViewSet(
    mixins.ListModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    """管理者向け会員一覧・アカウント停止/解除（管理者のみ）"""

    queryset = User.objects.filter(
        role=User.Role.MEMBER).order_by("-created_at")
    serializer_class = AdminUserSerializer
    permission_classes = [IsAdminRole]


class RegisterView(generics.CreateAPIView):
    """POST /api/v1/auth/register"""

    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


class LoginView(TokenObtainPairView):
    """POST /api/v1/auth/login (email/password で JWT を発行)"""

    permission_classes = [permissions.AllowAny]


class MeView(APIView):
    """GET/PATCH /api/v1/users/me"""

    permission_classes = [permissions.IsAuthenticated]
    # このViewはAPIViewのためget_serializer_classを持たず、drf-spectacularが
    # シリアライザを自動推測できない。各アクションに@extend_schemaで明示する。
    serializer_class = UserSerializer

    @extend_schema(responses=UserSerializer)
    def get(self, request):
        return Response(UserSerializer(request.user).data)

    @extend_schema(request=UserSerializer, responses=UserSerializer)
    def patch(self, request):
        serializer = UserSerializer(
            request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class AddressViewSet(viewsets.ModelViewSet):
    """/api/v1/users/me/addresses"""

    serializer_class = AddressSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)
