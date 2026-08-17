from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import Address

User = get_user_model()

class AdminUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "email", "first_name", "phone_number", "is_active", "created_at"]
        read_only_fields = ["id", "email", "created_at"]
 
class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "email", "name", "phone_number", "role", "created_at"]
        read_only_fields = ["id", "role", "created_at"]

    # AbstractUser には name フィールドが無いため first_name を name として扱う例
    name = serializers.CharField(source="first_name", required=False)


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ["email", "password", "first_name", "phone_number"]

    def create(self, validated_data):
        password = validated_data.pop("password")
        validated_data["username"] = validated_data["email"]
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user


class AddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = Address
        fields = [
            "id",
            "postal_code",
            "prefecture",
            "city",
            "town",
            "block_number",
            "building_name",
            "room_number",
            "recipient_name",
            "is_default",
        ]
        read_only_fields = ["id"]
