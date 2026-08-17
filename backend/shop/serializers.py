from rest_framework import serializers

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


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "parent", "name", "display_order"]


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ["id", "image_url", "display_order"]


class ProductSummarySerializer(serializers.ModelSerializer):
    thumbnail_url = serializers.SerializerMethodField()
    average_rating = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id", "name", "price", "thumbnail_url", "in_stock", "average_rating"
        ]

    def get_thumbnail_url(self, obj):
        first_image = obj.images.order_by("display_order").first()
        return first_image.image_url if first_image else None

    def get_average_rating(self, obj):
        reviews = obj.reviews.filter(is_hidden=False)
        if not reviews:
            return None

        return round(sum(r.rating for r in reviews)/len(reviews), 1)


class ProductDetailSerializer(serializers.ModelSerializer):
    images = ProductImageSerializer(many=True, read_only=True)
    average_rating = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id",
            "category",
            "name",
            "description",
            "price",
            "stock_quantity",
            "is_published",
            "images",
            "average_rating",
            "created_at",
        ]

    def get_average_rating(self, obj):
        reviews = obj.reviews.filter(is_hidden=False)
        if not reviews:
            return None
        return round(sum(r.rating for r in reviews) / len(reviews), 1)


class ReviewSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source="user.first_name", read_only=True)

    class Meta:
        model = Review
        fields = ["id", "user_name", "rating", "comment", "created_at"]
        read_only_fields = ["id", "user_name", "created_at"]


class CartItemSerializer(serializers.ModelSerializer):
    product_id = serializers.UUIDField(source="product.id", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)
    unit_price = serializers.IntegerField(
        source="product.price", read_only=True)
    subtotal = serializers.IntegerField(read_only=True)

    class Meta:
        model = CartItem
        fields = [
            "id", "product_id", "product_name", "unit_price", "quantity", "subtotal"
        ]


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = [
            "product", "product_name_snapshot", "unit_price_snapshot", "quantity"
        ]


class OrderSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ["id", "status", "total_amount", "ordered_at"]


class OrderDetailSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "id", "status", "items", "address", "total_amount", "ordered_at"
        ]


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = [
            "id", "method", "status", "transaction_id", "amount", "paid_at"
        ]
