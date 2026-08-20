// Django バックエンド(EC Site API)のレスポンスに準拠した型定義。
// バックエンドはsnake_caseだが、フロント内部ではcamelCaseに統一し、
// src/api/* の中でマッピングを行う。

export type UserRole = "member" | "admin";

// GET/PATCH /api/v1/users/me のレスポンスは未文書化のため、
// 一般的なDjangoの慣習(is_staffで管理者判定)を仮定している。
// 実際のフィールドと異なる場合は src/api/auth.ts の toAuthUser() を修正すること。
export interface User {
  id: string;
  email: string;
  name: string;
  phoneNumber: string;
  role: UserRole;
}

export interface Address {
  id: string;
  postalCode: string;
  prefecture: string;
  city: string;
  town: string;
  blockNumber: string;
  buildingName: string;
  roomNumber: string;
  recipientName: string;
  isDefault: boolean;
}

export interface Category {
  id: string;
  parentId: string | null;
  name: string;
  displayOrder: number;
}

export interface ProductImage {
  id: string;
  imageUrl: string;
  displayOrder: number;
}

// 商品一覧(/api/v1/products/)で返る簡易情報
export interface ProductSummary {
  id: string;
  name: string;
  price: number;
  thumbnailUrl: string;
  inStock: boolean;
  averageRating: number;
}

// 商品詳細(/api/v1/products/{id}/)
export interface Product {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  stockQuantity: number;
  isPublished: boolean;
  images: ProductImage[];
  averageRating: number;
  createdAt: string;
}

export interface CartItem {
  id: string;
  productId: string;
  quantity: number;
}

export type OrderStatus =
  | "pending" // 注文受付
  | "paid" // 入金確認
  | "preparing" // 発送準備
  | "shipped" // 発送済み
  | "cancelled"; // キャンセル

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "注文受付",
  paid: "入金確認",
  preparing: "発送準備",
  shipped: "発送済み",
  cancelled: "キャンセル",
};

export interface OrderItem {
  productId: string;
  productNameSnapshot: string;
  unitPriceSnapshot: number;
  quantity: number;
}

// 注文一覧(/api/v1/orders/)で返る簡易情報。itemsは含まれない。
export interface OrderSummary {
  id: string;
  status: OrderStatus;
  totalAmount: number;
  orderedAt: string;
}

// 注文詳細(/api/v1/orders/{id}/)。addressはUUID参照のみで、
// 展開済みの住所情報は含まれないため、表示時は住所一覧と突き合わせる。
export interface Order {
  id: string;
  status: OrderStatus;
  items: OrderItem[];
  addressId: string;
  totalAmount: number;
  orderedAt: string;
}

export interface Review {
  id: string;
  userId: string | null;
  userName: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  createdAt: string;
}

// フロント用の複合ビュー型
export interface ProductWithCategory extends Product {
  category: Category | null;
  reviewCount: number;
}

export interface CartItemView extends CartItem {
  product: ProductSummary;
  subtotal: number;
}

export interface ApiError {
  message: string;
  status: number;
}
