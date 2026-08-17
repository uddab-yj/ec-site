"""
accounts/permissions.py（新規ファイル）

User.role（"admin" / "member"）を基準にした権限クラス。
Django標準の is_staff / is_superuser とは別軸の、このプロジェクト独自の
管理者判定なので、is_staff ベースの permissions.IsAdminUser の代わりに
こちらを全てのAPIで一貫して使用する。
"""

from rest_framework import permissions


class IsAdminRole(permissions.BasePermission):
    """User.role == 'admin' のユーザーのみ許可する。"""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and getattr(request.user, "role", None) == "admin"
        )


class IsAdminRoleOrReadOnly(permissions.BasePermission):
    """安全なメソッド（GET/HEAD/OPTIONS）は誰でも許可し、
    作成・更新・削除は role == 'admin' のユーザーのみ許可する。"""

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return bool(
            request.user
            and request.user.is_authenticated
            and getattr(request.user, "role", None) == "admin"
        )


def is_admin_user(user) -> bool:
    """get_queryset() 内などで「管理者かどうか」を判定する共通ヘルパー。"""
    return bool(user and user.is_authenticated and getattr(user, "role", None) == "admin")
