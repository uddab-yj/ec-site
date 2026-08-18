import uuid

from django.core.files.storage import default_storage
from django.db import IntegrityError, transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework import serializers
from drf_spectacular.utils import extend_schema, extend_schema_view

from accounts.models import Address
from .models import (
    CartItem,
    Category,
    Order,
    OrderItem,
    Payment,
    Product,
    ProductImage,
    Review
)
from .serializers import (
    CartAddItemRequestSerializer,
    CartItemSerializer,
    CartModifyItemRequestSerializer,
    CartResponseSerializer,
    CategorySerializer,
    OrderDetailSerializer,
    OrderSummarySerializer,
    ProductDetailSerializer,
    ProductSummarySerializer,
    ReviewSerializer,
)


class IsAdminOrReadOnly(permissions.BasePermission):
    """安全なメソッド（GET/HEAD/OPTIONS）は誰でも許可し、
    作成・更新・削除は is_staff のユーザーのみ許可する。"""

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.is_staff
        )


class CategoryViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet
):
    """GET /api/v1/categories （書き込みは管理者のみ）"""

    queryset = Category.objects.all().order_by("display_order")
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]


ALLOWED_IMAGE_CONTENT_TYPES = {"image/jpeg",
                               "image/png", "image/webp", "image/gif"}
MAX_IMAGE_UPLOAD_SIZE = 5 * 1024 * 1024  # 5MB


class ProductViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """
    GET    /api/v1/products/           商品一覧（公開商品のみ。管理者は非公開も含む）
    GET    /api/v1/products/{id}/      商品詳細（同上）
    POST   /api/v1/products/           商品作成（管理者のみ・multipart/form-data対応）
    PATCH  /api/v1/products/{id}/      商品更新（管理者のみ・multipart/form-data対応）
    PUT    /api/v1/products/{id}/      商品更新（管理者のみ）
    DELETE /api/v1/products/{id}/      商品削除（管理者のみ）
    """

    permission_classes = [IsAdminOrReadOnly]

    def get_serializer_class(self):
        if self.action == "list":
            return ProductSummarySerializer
        return ProductDetailSerializer

    def get_queryset(self):
        qs = Product.objects.all().order_by("-created_at")

        user = self.request.user
        is_admin = bool(user and user.is_authenticated and user.is_staff)
        if not is_admin:
            qs = qs.filter(is_published=True)

        params = self.request.query_params

        keyword = params.get("keyword")
        if keyword:
            qs = qs.filter(Q(name__icontains=keyword) |
                           Q(description__icontains=keyword))

        category_id = params.get("category_id")
        if category_id:
            qs = qs.filter(category_id=category_id)

        min_price = params.get("min_price")
        if min_price:
            qs = qs.filter(price__gte=min_price)

        max_price = params.get("max_price")
        if max_price:
            qs = qs.filter(price__lte=max_price)

        sort = params.get("sort")
        sort_map = {
            "newest": "-created_at",
            "price_asc": "price",
            "price_desc": "-price",
        }
        if sort in sort_map:
            qs = qs.order_by(sort_map[sort])

        return qs

    def perform_create(self, serializer):
        with transaction.atomic():
            product = serializer.save()
            self._sync_images(product)

    def perform_update(self, serializer):
        with transaction.atomic():
            product = serializer.save()
            self._sync_images(product)

    def _get_multi(self, key):
        """multipart（QueryDict）・JSON（通常のdict/list）のどちらで来ても
        同じように複数値を取り出すためのヘルパー。"""
        data = self.request.data
        if hasattr(data, "getlist"):
            return [v for v in data.getlist(key) if v]
        value = data.get(key)
        if isinstance(value, list):
            return [v for v in value if v]
        return [value] if value else []

    def _sync_images(self, product):
        """
        image_urls（残す既存画像のURL）・images（新規アップロードファイル）の
        どちらかがリクエストに含まれていれば、画像を全て置き換える。
        どちらも無ければ画像には触れない。
        """
        keep_urls = self._get_multi("image_urls")
        new_files = self.request.FILES.getlist("images")

        if not keep_urls and not new_files:
            return

        images_to_create = []
        order = 1

        for url in keep_urls:
            images_to_create.append(
                ProductImage(product=product, image_url=url,
                             display_order=order)
            )
            order += 1

        for file in new_files:
            if file.content_type not in ALLOWED_IMAGE_CONTENT_TYPES:
                raise ValidationError(
                    f"対応していない画像形式です（{file.name}）。"
                    "jpeg/png/webp/gifのみアップロードできます。"
                )
            if file.size > MAX_IMAGE_UPLOAD_SIZE:
                raise ValidationError(
                    f"ファイルサイズが大きすぎます（{file.name}）。5MB以下にしてください。"
                )

            ext = file.name.rsplit(
                ".", 1)[-1].lower() if "." in file.name else "jpg"
            filename = f"products/{uuid.uuid4()}.{ext}"
            saved_path = default_storage.save(filename, file)
            image_url = self.request.build_absolute_uri(
                default_storage.url(saved_path))
            images_to_create.append(
                ProductImage(product=product, image_url=image_url,
                             display_order=order)
            )
            order += 1

        # ここまでの処理が全て成功して初めて既存画像を削除・入れ替える
        # （perform_create/perform_update が transaction.atomic() で
        #   囲まれているため、この後の処理が失敗しても商品作成自体が
        #   ロールバックされる）
        product.images.all().delete()
        ProductImage.objects.bulk_create(images_to_create)

    @action(detail=True, methods=["get", "post"])
    def reviews(self, request, pk=None):
        product = self.get_object()

        if request.method == "GET":
            reviews = product.reviews.filter(is_hidden=False)
            serializer = ReviewSerializer(reviews, many=True)
            return Response(serializer.data)

        # POST: 購入済みユーザーのみレビュー投稿可
        if not request.user.is_authenticated:
            return Response(status=status.HTTP_401_UNAUTHORIZED)

        purchased = OrderItem.objects.filter(
            order__user=request.user, product=product
        ).exists()
        if not purchased:
            return Response(
                {"message": "購入履歴がないため投稿できません"},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = ReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            # Review.unique_together = ("user", "product") のため、
            # 既にレビュー済みの場合は IntegrityError になる
            serializer.save(user=request.user, product=product)
        except IntegrityError:
            return Response(
                {"message": "この商品には既にレビューを投稿済みです"},
                status=status.HTTP_409_CONFLICT,
            )
        return Response(serializer.data, status=status.HTTP_201_CREATED)


@extend_schema_view(
    list=extend_schema(responses=CartResponseSerializer),
)
class CartViewSet(viewsets.ViewSet):
    """/api/v1/cart, /api/v1/cart/items"""

    permission_classes = [permissions.IsAuthenticated]
    # ViewSet には get_serializer_class が無いため、drf-spectacular が
    # 個別の @extend_schema を持たないアクションに出会った際のフォールバック用。
    serializer_class = CartItemSerializer

    def list(self, request):
        items = CartItem.objects.filter(user=request.user)
        serializer = CartItemSerializer(items, many=True)
        total = sum(item.subtotal for item in items)
        return Response({"items": serializer.data, "total_amount": total})

    @extend_schema(
        request=CartAddItemRequestSerializer,
        responses=CartResponseSerializer,
    )
    @action(detail=False, methods=["post"], url_path="items")
    def add_item(self, request):
        product_id = request.data.get("product_id")
        if not product_id:
            return Response(
                {"message": "product_id は必須です"}, status=status.HTTP_400_BAD_REQUEST
            )

        try:
            quantity = int(request.data.get("quantity", 1))
        except (TypeError, ValueError):
            return Response(
                {"message": "quantity は整数で指定してください"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if quantity <= 0:
            return Response(
                {"message": "quantity は1以上で指定してください"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        product = get_object_or_404(Product, id=product_id, is_published=True)

        item, created = CartItem.objects.get_or_create(
            user=request.user, product=product, defaults={"quantity": quantity}
        )
        if not created:
            item.quantity += quantity

        if item.quantity > product.stock_quantity:
            return Response(
                {"message": f"{product.name} の在庫数を超えています"},
                status=status.HTTP_409_CONFLICT,
            )
        item.save()

        return self.list(request)

    @extend_schema(
        request=CartModifyItemRequestSerializer,
        responses=CartResponseSerializer,
    )
    @action(detail=True, methods=["patch", "delete"], url_path="items")
    def modify_item(self, request, pk=None):
        item = get_object_or_404(CartItem, id=pk, user=request.user)

        if request.method == "DELETE":
            item.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)

        try:
            quantity = int(request.data.get("quantity", item.quantity))
        except (TypeError, ValueError):
            return Response(
                {"message": "quantity は整数で指定してください"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if quantity <= 0:
            return Response(
                {"message": "quantity は1以上で指定してください"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if quantity > item.product.stock_quantity:
            return Response(
                {"message": f"{item.product.name} の在庫数を超えています"},
                status=status.HTTP_409_CONFLICT,
            )

        item.quantity = quantity
        item.save()
        return self.list(request)


class OrderViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """/api/v1/orders"""

    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = Order.objects.all().order_by("-ordered_at")
        user = self.request.user
        is_admin = bool(user and user.is_authenticated and user.is_staff)
        if not is_admin:
            qs = qs.filter(user=user)
        return qs

    def get_serializer_class(self):
        if self.action in ("retrieve", "create"):
            return OrderDetailSerializer
        return OrderSummarySerializer

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        address_id = request.data.get("address_id")
        if not address_id:
            return Response(
                {"message": "address_id は必須です"}, status=status.HTTP_400_BAD_REQUEST
            )
        # 本人の住所であることを検証する（他人の住所IDを指定できないようにする）
        address = get_object_or_404(Address, id=address_id, user=request.user)

        cart_items = CartItem.objects.filter(user=request.user)
        if not cart_items:
            return Response({"message": "カートが空です"}, status=status.HTTP_400_BAD_REQUEST)

        for item in cart_items:
            if item.quantity > item.product.stock_quantity:
                return Response(
                    {"message": f"{item.product.name} の在庫が不足しています"},
                    status=status.HTTP_409_CONFLICT,
                )

        total_amount = sum(item.subtotal for item in cart_items)
        order = Order.objects.create(
            user=request.user,
            address=address,
            total_amount=total_amount,
        )

        for item in cart_items:
            OrderItem.objects.create(
                order=order,
                product=item.product,
                product_name_snapshot=item.product.name,
                unit_price_snapshot=item.product.price,
                quantity=item.quantity,
            )
            item.product.stock_quantity -= item.quantity
            item.product.save()

        Payment.objects.create(
            order=order,
            method=request.data.get("payment_method", "credit_card"),
            amount=total_amount,
        )

        cart_items.delete()

        serializer = OrderDetailSerializer(order)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        order = self.get_object()
        if order.status in (Order.Status.SHIPPED, Order.Status.CANCELLED):
            return Response(
                {"message": "発送済みのためキャンセルできません"},
                status=status.HTTP_409_CONFLICT,
            )
        order.status = Order.Status.CANCELLED
        order.save()
        return Response(OrderDetailSerializer(order).data)

    @action(
        detail=True,
        methods=["patch"],
        url_path="status",
        permission_classes=[permissions.IsAdminUser],
    )
    def update_status(self, request, pk=None):
        """管理者専用: 注文ステータスを更新する"""
        from .serializers import OrderDetailSerializer

        order = self.get_object()
        new_status = request.data.get("status")
        valid_statuses = [c[0] for c in Order.Status.choices]
        if new_status not in valid_statuses:
            return Response(
                {"message":
                    f"status は次のいずれかで指定してください: {', '.join(valid_statuses)}"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        order.status = new_status
        order.save()
        return Response(OrderDetailSerializer(order).data)

# ============================================================
# 2. レビュー管理（新規）
# ============================================================


class AdminReviewSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = Review
        fields = [
            "id",
            "user",
            "user_name",
            "product",
            "product_name",
            "rating",
            "comment",
            "is_hidden",
            "created_at",
        ]
        read_only_fields = ["id", "user", "product",
                            "rating", "comment", "created_at"]

    def get_user_name(self, obj):
        # Userモデルのフィールド構成に合わせて調整してください
        first_name = getattr(obj.user, "first_name", "") or ""
        return first_name or obj.user.email


class AdminReviewViewSet(
    mixins.ListModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    """管理者向けレビュー一覧・非表示切替（管理者のみ）"""

    queryset = Review.objects.all().order_by("-created_at")
    serializer_class = AdminReviewSerializer
    permission_classes = [permissions.IsAdminUser]
