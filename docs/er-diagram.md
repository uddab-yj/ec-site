# ER図(ECサイト)

## 概要

会員・住所・カテゴリ・商品・カート・注文・決済・レビューの8テーブルで構成する。
詳細な機能要件は `requirements.md` を参照。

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

## テーブル補足

- `ORDER_ITEM` は注文時点の商品名・単価をスナップショットとして保持し、後から商品情報が変更されても注文内容が変わらないようにする。
- `CATEGORY` は自己参照により大カテゴリ/中カテゴリの階層構造を表現する。
- `PAYMENT` は `ORDER` と1対1。決済手段を将来的に複数対応する場合は、決済トランザクション単位でテーブルを分離する拡張が可能。

## リレーション一覧

| テーブル | 関連テーブル | 関係 |
|---|---|---|
| USER | ADDRESS | 1対多(1人の会員が複数の住所を持つ) |
| USER | CART_ITEM | 1対多 |
| USER | ORDER | 1対多 |
| USER | REVIEW | 1対多 |
| CATEGORY | CATEGORY | 自己参照(親子階層) |
| CATEGORY | PRODUCT | 1対多 |
| PRODUCT | PRODUCT_IMAGE | 1対多 |
| PRODUCT | CART_ITEM | 1対多 |
| PRODUCT | ORDER_ITEM | 1対多 |
| PRODUCT | REVIEW | 1対多 |
| ORDER | ORDER_ITEM | 1対多(注文明細) |
| ORDER | PAYMENT | 1対1 |
| ORDER | ADDRESS | 多対1(配送先) |
