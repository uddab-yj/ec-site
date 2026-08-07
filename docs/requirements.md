# ECサイト 要件定義書

## 1. システム概要

一般消費者向けにアパレル・雑貨などの商品を販売するECサイト。
利用者は会員登録の上で商品を検索・購入し、注文履歴の確認やレビュー投稿を行える。
運営者(管理者)は商品・在庫・注文・会員を管理する。

### 1.1 対象ユーザー

| ユーザー種別 | 概要 |
|---|---|
| ゲスト | 未ログインで商品閲覧・検索が可能 |
| 会員(購入者) | 会員登録済みのユーザー。カート・注文・レビューが可能 |
| 管理者 | 商品・在庫・注文・会員を管理する運営スタッフ |

## 2. 機能要件

### 2.1 会員管理
- 会員登録(メールアドレス・パスワード・氏名・電話番号)
- ログイン・ログアウト(JWTによるトークン認証)
- パスワードリセット(メール送信によるリセットリンク発行)
- プロフィール編集(氏名・電話番号・パスワード変更)
- 配送先住所の登録・編集・削除(複数登録可、デフォルト住所設定)

### 2.2 商品管理
- 商品一覧表示(ページネーション対応)
- カテゴリ別・キーワード検索、価格帯・並び替え(新着順/価格順/人気順)によるフィルタリング
- 商品詳細表示(画像複数枚、説明、価格、在庫数、レビュー一覧)
- カテゴリ管理(階層構造:大カテゴリ/中カテゴリ)
- 在庫管理(在庫数の増減、在庫切れ表示)

### 2.3 カート機能
- 商品のカート追加・数量変更・削除
- カート内容の合計金額表示
- ログイン時はカート内容をサーバー側に保持

### 2.4 注文・決済管理
- カートから注文確定(配送先・支払方法の選択)
- 決済処理(クレジットカード決済を想定、決済代行サービス連携)
- 注文確認メール送信
- 注文履歴一覧・注文詳細の確認
- 注文ステータス管理(注文受付/入金確認/発送準備/発送済み/キャンセル)
- キャンセル申請(発送前のみ)

### 2.5 レビュー機能
- 購入済み商品へのレビュー投稿(評価5段階・コメント)
- レビュー一覧・平均評価の表示
- 不適切レビューの管理者による非表示化

### 2.6 管理者機能
- 商品の登録・編集・削除・公開/非公開切替
- カテゴリの登録・編集・削除
- 注文一覧・詳細確認、ステータス更新
- 会員一覧・詳細確認、アカウント停止
- 売上集計(簡易ダッシュボード)

## 3. 非機能要件

| 分類 | 要件 |
|---|---|
| 性能 | 商品一覧・検索APIのレスポンスは平均1秒以内 |
| 可用性 | 稼働率99.5%以上、計画メンテナンスは深夜帯に実施 |
| セキュリティ | 通信はTLS化、パスワードはハッシュ化(bcrypt等)して保存、決済情報は自社DBに非保持(決済代行サービスに委譲) |
| 拡張性 | カテゴリ・決済手段・配送方法の追加に対応できる設計とする |
| ログ・監査 | 注文・決済・会員情報変更操作のログを保持 |
| データバックアップ | DBの日次バックアップを取得し、30日間保持 |
| 対応端末 | PC・スマートフォン(レスポンシブ対応) |

## 4. システム構成(概要)

- フロントエンド:SPA(Web/スマートフォンブラウザ)
- バックエンド:REST API(本ドキュメントのOpenAPI仕様に準拠)
- データベース:RDBMS(MySQL/PostgreSQL等を想定)
- 外部連携:決済代行サービスAPI、メール送信サービス

## 5. ER図

```mermaid
erDiagram
    USER ||--o{ ADDRESS : "所有する"
    USER ||--o{ CART_ITEM : "保持する"
    USER ||--o{ ORDER : "発注する"
    USER ||--o{ REVIEW : "投稿する"

    CATEGORY ||--o{ CATEGORY : "親子関係"
    CATEGORY ||--o{ PRODUCT : "分類する"

    PRODUCT ||--o{ PRODUCT_IMAGE : "持つ"
    PRODUCT ||--o{ CART_ITEM : "含まれる"
    PRODUCT ||--o{ ORDER_ITEM : "含まれる"
    PRODUCT ||--o{ REVIEW : "対象になる"

    ORDER ||--|{ ORDER_ITEM : "内訳を持つ"
    ORDER ||--|| PAYMENT : "紐づく"
    ORDER }o--|| ADDRESS : "配送先とする"

    USER {
        string id PK
        string email UK
        string password_hash
        string name
        string phone_number
        string role "member / admin"
        datetime created_at
        datetime updated_at
    }

    ADDRESS {
        string id PK
        string user_id FK
        string postal_code
        string prefecture
        string city
        string line1
        string line2
        string recipient_name
        boolean is_default
        datetime created_at
    }

    CATEGORY {
        string id PK
        string parent_id FK "自己参照・NULL可"
        string name
        int display_order
    }

    PRODUCT {
        string id PK
        string category_id FK
        string name
        text description
        int price
        int stock_quantity
        boolean is_published
        datetime created_at
        datetime updated_at
    }

    PRODUCT_IMAGE {
        string id PK
        string product_id FK
        string image_url
        int display_order
    }

    CART_ITEM {
        string id PK
        string user_id FK
        string product_id FK
        int quantity
        datetime updated_at
    }

    ORDER {
        string id PK
        string user_id FK
        string address_id FK
        string status "pending/paid/preparing/shipped/cancelled"
        int total_amount
        datetime ordered_at
    }

    ORDER_ITEM {
        string id PK
        string order_id FK
        string product_id FK
        string product_name_snapshot
        int unit_price_snapshot
        int quantity
    }

    PAYMENT {
        string id PK
        string order_id FK
        string method "credit_card / etc"
        string status "authorized/captured/failed/refunded"
        string transaction_id
        int amount
        datetime paid_at
    }

    REVIEW {
        string id PK
        string user_id FK
        string product_id FK
        int rating "1-5"
        text comment
        boolean is_hidden
        datetime created_at
    }
```

### 5.1 テーブル補足

- `ORDER_ITEM` は注文時点の商品名・単価をスナップショットとして保持し、後から商品情報が変更されても注文内容が変わらないようにする。
- `CATEGORY` は自己参照により大カテゴリ/中カテゴリの階層構造を表現する。
- `PAYMENT` は `ORDER` と1対1。決済手段を将来的に複数対応する場合は、決済トランザクション単位でテーブルを分離する拡張が可能。
