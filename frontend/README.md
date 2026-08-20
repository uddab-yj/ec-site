# THANGKA ART — EC Frontend 手順書

本ドキュメントは、プロジェクトの新規作成手順および、既存リポジトリのセットアップ手順をまとめたものです。
機能仕様やAPI連携の詳細は [SPEC.md](./SPEC.md) を参照する。

## 目次

- [動作環境](#動作環境)
- [1. プロジェクトの作成手順（新規構築時）](#1-プロジェクトの作成手順新規構築時)
- [2. セットアップ手順（このリポジトリを使う場合）](#2-セットアップ手順このリポジトリを使う場合)
- [3. ビルド・Lintコマンド一覧](#3-ビルドlintコマンド一覧)

## 動作環境

- Node.js: v20 以上（React 19 / Vite 8 / TypeScript 6 系を使用するため、最新のLTSを推奨）
- npm: v10 以上
- Django バックエンド: DRF + JWT + drf-spectacular 構成（別リポジトリ、`localhost:8000` で起動している前提）

### 主なバージョン（`package.json`より）

| パッケージ | バージョン |
|---|---|
| react / react-dom | ^19.2.8 |
| vite | ^8.2.0 |
| typescript | ~6.0.2 |
| @reduxjs/toolkit / react-redux | ^2.12.0 / ^9.3.0 |
| react-router-dom | ^7.18.2 |
| tailwindcss | ^4.3.3 |
| oxlint | ^1.75.0 |

バージョン確認:

```bash
node -v
npm -v
```

## 1. プロジェクトの作成手順（新規構築時）

このリポジトリを新規に立ち上げた際の手順です。ゼロから同構成のプロジェクトを作る場合は以下を参照する。

### 1-1. Node.js のインストール

>> [Node.js公式サイト](https://nodejs.org/)からLTS版をインストールする。バージョン管理には [nvm](https://github.com/nvm-sh/nvm) の利用を推奨

```bash
nvm install --lts
nvm use --lts
```

### 1-2. Vite + React + TypeScript プロジェクトの作成

```bash
npm create vite@latest frontend -- --template react-ts
cd frontend
```

### 1-3. 主要ライブラリの導入

```bash
# 状態管理
npm install @reduxjs/toolkit react-redux

# ルーティング
npm install react-router-dom

# ユーティリティ・UI
npm install clsx date-fns lucide-react react-icons

# スタイリング（Tailwind CSS v4）
npm install -D tailwindcss @tailwindcss/postcss postcss autoprefixer

# Lint
npm install -D oxlint
```

Tailwind CSS v4系では `tailwind.config.js` や `npx tailwindcss init` は不要です。代わりに以下を設定します。

`postcss.config.js`:

```js
export default {
  plugins: {
    "@tailwindcss/postcss": {},
    autoprefixer: {},
  },
};
```

`src/index.css`（先頭に追加）:

```css
@import "tailwindcss";
```

`package.json` の `scripts` は以下の構成にしています。

```json
{
  "dev": "vite",
  "build": "tsc -b && vite build",
  "lint": "oxlint",
  "preview": "vite preview"
}
```

>> Lintは ESLint ではなく [oxlint](https://oxc.rs/docs/guide/usage/linter.html)（Rust製の高速リンター）を採用

### 1-4. ディレクトリ構成

```
src/
├── api/
│   ├── httpClient.ts     # Django APIクライアント（JWT付与・401時自動リフレッシュ・multipart対応）
│   ├── auth.ts            # 認証
│   ├── products.ts        # 商品閲覧・管理者CRUD・画像アップロード
│   ├── categories.ts      # カテゴリCRUD
│   ├── cart.ts             # カート
│   ├── addresses.ts       # 配送先住所
│   ├── orders.ts           # 注文（会員・管理者共通エンドポイント）
│   ├── reviews.ts          # レビュー（閲覧・投稿・管理者向け一覧/非表示切替）
│   └── admin.ts             # 会員管理・ダッシュボード集計
├── app/
│   ├── store.ts             # configureStore（Redux Toolkit）
│   └── hooks.ts             # 型付きuseAppDispatch / useAppSelector
├── features/                # RTKスライス（状態・非同期処理の実体）
│   ├── auth/authSlice.ts    # 認証状態・login/register/init のcreateAsyncThunk
│   ├── cart/cartSlice.ts    # カート状態・fetch/add/updateQuantity/removeのthunk
│   └── toast/toastSlice.ts  # トースト通知（自動消去thunk付き）
├── hooks/                    # コンポーネントから使う薄いラッパーフック
│   ├── useAuth.ts
│   ├── useCart.ts
│   └── useToast.ts
├── types/                    # 型定義（Django APIのレスポンスに準拠）
├── components/
│   ├── layout/               # ヘッダー・フッター・会員/管理者レイアウト
│   ├── ui/                    # 汎用UIコンポーネント
│   └── product/               # 商品カード等
├── pages/                     # 会員向けページ
│   ├── mypage/                # マイページ配下
│   └── admin/                 # 管理者向けページ
└── routes/                    # 認証・権限ガード（RequireAuth / RequireAdmin）
```

### 1-5. Django バックエンドとの接続設定

`.env.development` を作成し、Django APIのベースURLを設定します。

```
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

`src/api/httpClient.ts` にJWT付与・401時の自動リフレッシュ・`multipart/form-data`対応のAPIクライアントを実装します。

## 2. セットアップ手順（このリポジトリを使う場合）

既にクローン済みのこのリポジトリをセットアップする場合は以下の手順のみで起動できます。

### 2-1. 依存パッケージのインストール

```bash
npm install
```

### 2-2. 環境変数の設定

`.env.development` にDjango APIのベースURLを設定します（初期値は下記）。

```
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

### 2-3. 開発サーバーの起動

```bash
npm run dev
```

`http://localhost:5173` で起動します。Djangoサーバー側の `CORS_ALLOWED_ORIGINS` にこのオリジンが許可されている必要があります。

### 2-4. 商品画像アップロード機能を使う場合の追加設定

Django側で `MEDIA_URL` / `MEDIA_ROOT` の設定、および開発時のメディア配信設定（`urlpatterns += static(...)`）が必要です。
画像は商品の作成・更新リクエスト（`POST/PATCH /products/`）に`multipart/form-data`で直接含めており、アップロード専用のエンドポイントは使用していません。

## 3. ビルド・Lintコマンド一覧

```bash
npm run dev        # 開発サーバー起動
npm run build       # 型チェック（tsc -b）を含む本番ビルド（dist/に出力）
npm run preview      # ビルド結果のプレビュー
npm run lint          # oxlintによる静的解析
```
