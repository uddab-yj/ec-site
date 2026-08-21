# THANGKA ART — EC Site

チベット仏教のタンカ(仏画)と、祈りにまつわる品々を扱う専門ECサイトです。
モノレポ構成で、フロントエンド(React)とバックエンド(Django)を1つのリポジトリで管理しています。

- **本番サイト**: https://uddab-yonjan.com

## リポジトリ構成

```
ec-site/
├── .github/workflows/       # CI/CD（GitHub Actions）
│   ├── deploy-frontend.yml  # S3 + CloudFrontへの自動デプロイ
│   └── deploy-backend.yml   # ECR push + ECS Express Modeへの自動デプロイ
├── frontend/                 # React + TypeScript + Vite
└── backend/                  # Django + Django REST Framework
```

## 技術スタック

| レイヤー | 技術 |
|---|---|
| フロントエンド | React 18, TypeScript, Vite, Tailwind CSS, Redux Toolkit |
| バックエンド | Django 6.1, Django REST Framework, djangorestframework-simplejwt |
| データベース | MySQL 8.0 (Amazon RDS) |
| 画像ストレージ | Amazon S3（`django-storages`経由） |
| インフラ | AWS（VPC, RDS, S3, ECR, ECS Express Mode, CloudFront, Route 53, ACM） |
| CI/CD | GitHub Actions（OIDC認証、アクセスキー不要） |

## クイックスタート(ローカル開発)

### バックエンド

```bash
mkdir backend && cd backend
python3 -m venv venv
source venv/bin/activate      # Windowsは venv\Scripts\activate

pip install django djangorestframework djangorestframework-simplejwt \
  drf-spectacular django-cors-headers python-dotenv mysqlclient gunicorn \
  django-storages boto3

django-admin startproject config .
python manage.py startapp accounts
python manage.py startapp shop

cp .env.example .env          # 内容を編集（DB接続情報等）
python manage.py migrate
python manage.py runserver
```

#### requirements.txt の作成
```bash
pip freeze > requirements.txt  
```

### フロントエンド

```bash
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install
cp .env.example .env.development   # VITE_API_BASE_URL を http://localhost:8000/api/v1 に設定
npm run dev
```

`http://localhost:5173` で起動します。

## 主な機能

### 会員(購入者)向け
- 会員登録・ログイン(JWT)
- 商品一覧(検索・カテゴリ絞り込み・価格帯・並び替え)、商品詳細
- カート、注文確定、注文履歴、レビュー投稿

### 管理者向け(`role=admin`のユーザーのみ)
- ダッシュボード、商品管理(画像アップロード含む)、カテゴリ管理
- 注文管理、会員管理、レビュー管理

## インフラ構成の概要

```
[利用者] ──HTTPS──▶ Route 53 ──▶ CloudFront ──▶ S3（フロント静的ファイル）
                    │
                    └──▶ Route 53 ──▶ ALB(ECS Express Mode) ──▶ ECS Fargate(Django)
                                        │ パブリックサブネット          │
                                        │                          S3(商品画像)
                                        └────── VPC内部通信 ──────▶ RDS(MySQL・プライベートサブネット)
```

- バックエンドは **Amazon ECS Express Mode** で稼働
- NAT Gatewayは使わず、ECSタスクをパブリックサブネットに配置してコストを抑制
- 商品画像は `AWS_STORAGE_BUCKET_NAME` 環境変数が設定されている場合のみ、S3に自動保存される設計


## CI/CD

`main`ブランチへのpushで、変更されたディレクトリに応じて自動デプロイされます。

| ワークフロー | トリガー | 処理内容 |
|---|---|---|
| `deploy-frontend.yml` | `frontend/**`の変更 | ビルド → S3へsync → CloudFrontキャッシュ削除 |
| `deploy-backend.yml` | `backend/**`の変更 | Dockerビルド → ECRへpush → ECS Express Modeサービスを強制再デプロイ |

認証はGitHub OIDCによる一時的なIAMロール引き受け方式で、長期的なアクセスキーは使用していません。
必要な設定(IAMロール・GitHub Secrets/Variables)は上記手順書の該当章を参照してください。

## 環境変数一覧

### バックエンド(`backend/.env` またはECSの環境変数)

| 変数名 | 説明 |
|---|---|
| `SECRET_KEY` | Djangoのシークレットキー(本番はSecrets Manager経由) |
| `DEBUG` | `True`/`False` |
| `ALLOWED_HOSTS` | 許可するホスト名(カンマ区切り) |
| `CORS_ALLOWED_ORIGINS` | フロントエンドのオリジン(カンマ区切り) |
| `DB_NAME` / `DB_USER` / `DB_PASSWORD` / `DB_HOST` / `DB_PORT` | RDS接続情報 |
| `AWS_STORAGE_BUCKET_NAME` | 商品画像用S3バケット名(未設定時はローカルディスク保存) |
| `AWS_S3_REGION_NAME` | S3のリージョン |

### フロントエンド(`frontend/.env.development` / `.env.production`)

| 変数名 | 説明 |
|---|---|
| `VITE_API_BASE_URL` | バックエンドAPIのベースURL |


