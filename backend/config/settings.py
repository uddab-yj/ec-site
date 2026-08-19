"""
Django settings for config project.
"""
import os
from pathlib import Path
from datetime import timedelta
from dotenv import load_dotenv

# プロジェクトルートディレクトリ: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent

# .envファイルを読み込む(BASE_DIRの場所は環境に合わせて調整)
load_dotenv(BASE_DIR / ".env")

# Django秘密鍵
# 本番環境では必ず環境変数から取得すること
SECRET_KEY = os.environ.get(
    "SECRET_KEY", "django-insecure-pksuw1afj_z9pww$&j)hvq3-7!@t2&25_y18v+bv2d9dajf@m$")

# デバッグモード
# 本番環境では False に設定する
DEBUG = os.environ.get("DEBUG", "True") == "True"

# アクセスを許可するホスト名
# 例: example.com,www.example.com
ALLOWED_HOSTS = os.environ.get("ALLOWED_HOSTS", "*").split(",")

# インストール済みアプリケーション
INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',

    # サードパーティ製
    "rest_framework",
    "rest_framework_simplejwt",
    "corsheaders",
    "drf_spectacular",
    "storages",

    # 自作アプリ
    "accounts",
    "shop",
]

# リクエスト／レスポンス処理ミドルウェア
MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    "corsheaders.middleware.CorsMiddleware",          # CORSヘッダー付与
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',      # CSRF対策
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

# URL設定
ROOT_URLCONF = 'config.urls'

# テンプレート設定
TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

# WSGI (本番向け)
WSGI_APPLICATION = 'config.wsgi.application'

# ASGI (WebSocket/非同期対応)
ASGI_APPLICATION = "config.asgi.application"

# Database
# https://docs.djangoproject.com/en/6.1/ref/settings/#databases
DATABASES = {
    'default': {
        "ENGINE": "django.db.backends.mysql",
        "NAME": os.environ.get("DB_NAME", "ec_site"),
        "USER": os.environ.get("DB_USER", "ec_user"),
        "PASSWORD": os.environ.get("DB_PASSWORD", "ec_password"),
        "HOST": os.environ.get("DB_HOST", "127.0.0.1"),
        "PORT": os.environ.get("DB_PORT", "3306"),
        "OPTIONS": {"charset": "utf8mb4"},
    }
}

# カスタムユーザーモデル
AUTH_USER_MODEL = "accounts.User"

# パスワードポリシー（Password validation）
# https://docs.djangoproject.com/en/6.1/ref/settings/#auth-password-validators
AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]

# 日本語設定
LANGUAGE_CODE = "ja"

# タイムゾーン
TIME_ZONE = "Asia/Tokyo"

# 国際化を有効
USE_I18N = True

# タイムゾーン対応を有効
USE_TZ = True

# Static files (CSS, JavaScript, Images)
# https://docs.djangoproject.com/en/6.1/howto/static-files/
STATIC_URL = 'static/'

STATIC_ROOT = BASE_DIR / 'staticfiles'

MEDIA_URL = "/media/"

MEDIA_ROOT = BASE_DIR / "media"

# Email
# https://docs.djangoproject.com/en/6.1/topics/email/#topic-email-configuration
MAILERS = {
    'default': {
        'BACKEND': 'django.core.mail.backends.console.EmailBackend',
    },
}

# Django REST Framework
REST_FRAMEWORK = {
    # JWT認証をデフォルト認証方式に設定
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),
    # 未認証ユーザーは閲覧のみ可能
    "DEFAULT_PERMISSION_CLASSES": (
        "rest_framework.permissions.IsAuthenticatedOrReadOnly",
    ),
    # ページネーション設定
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    # 1ページあたりの件数
    "PAGE_SIZE": 20,
    # OpenAPI スキーマ生成
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
}

# JWT設定
SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(hours=1),  # アクセストークン有効期限
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),  # リフレッシュトークン有効期限
}

# Swagger / OpenAPI設定
SPECTACULAR_SETTINGS = {
    "TITLE": "EC Site API",
    "DESCRIPTION": "ECサイト(商品・注文管理)のREST API",
    "VERSION": "1.0.0",
}

# CORS (フフロントエンド(Vue/Vite等)からのAPIアクセス許可)
CORS_ALLOWED_ORIGINS = os.environ.get(
    "CORS_ALLOWED_ORIGINS", "http://localhost:5173"
).split(",")

# ------------------------------------------------------------------
# 商品画像をS3に保存する設定
# AWS_STORAGE_BUCKET_NAME 環境変数が設定されている場合のみ有効化される
# ------------------------------------------------------------------
if os.environ.get("AWS_STORAGE_BUCKET_NAME"):
    STORAGES = {
        "default": {
            "BACKEND": "storages.backends.s3.S3Storage",
            "OPTIONS": {
                "bucket_name": os.environ["AWS_STORAGE_BUCKET_NAME"],
                "region_name": os.environ.get("AWS_S3_REGION_NAME", "ap-northeast-1"),
                "custom_domain": os.environ.get("AWS_S3_CUSTOM_DOMAIN") or None,
                "location": "media",
                "default_acl": None,
                "querystring_auth": False,
                "object_parameters": {"CacheControl": "max-age=86400"},
            },
        },
        "staticfiles": {
            "BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage",
        },
    }
