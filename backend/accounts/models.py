import uuid
from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    class Role(models.TextChoices):
        ADMIN = "admin", "管理者"
        MEMBER = "member", "会員"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True)
    phone_number = models.CharField(max_length=20, blank=True)

    role = models.CharField(
        max_length=10,
        choices=Role.choices,
        default=Role.MEMBER
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username"]

    def __str__(self):
        return self.email


class Address(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="addresses"
    )

    postal_code = models.CharField(max_length=8)
    prefecture = models.CharField(max_length=20)
    city = models.CharField(max_length=100)
    town = models.CharField(max_length=100)

    block_number = models.CharField(
        max_length=100,
        blank=True
    )

    building_name = models.CharField(
        max_length=100,
        blank=True
    )

    room_number = models.CharField(
        max_length=20,
        blank=True
    )
    recipient_name = models.CharField(max_length=100)
    is_default = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "addresses"
        indexes = [
            models.Index(fields=["postal_code"]),
            models.Index(fields=["user"]),
        ]

    def __str__(self):
        return (
            f"{self.prefecture}"
            f"{self.city}"
            f"{self.town}"
            f"{self.block_number}"
        )
