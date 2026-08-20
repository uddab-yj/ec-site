import { apiRequest, fetchAllPages } from "./httpClient";
import type { Order, OrderStatus, OrderSummary } from "../types";

interface RawOrderItem {
  product: string;
  product_name_snapshot: string;
  unit_price_snapshot: number;
  quantity: number;
}

interface RawOrderSummary {
  id: string;
  status: OrderStatus;
  total_amount: number;
  ordered_at: string;
}

interface RawOrderDetail extends RawOrderSummary {
  items: RawOrderItem[];
  address: string;
}

function toOrderSummary(raw: RawOrderSummary): OrderSummary {
  return {
    id: raw.id,
    status: raw.status,
    totalAmount: raw.total_amount,
    orderedAt: raw.ordered_at,
  };
}

function toOrder(raw: RawOrderDetail): Order {
  return {
    id: raw.id,
    status: raw.status,
    items: raw.items.map((i) => ({
      productId: i.product,
      productNameSnapshot: i.product_name_snapshot,
      unitPriceSnapshot: i.unit_price_snapshot,
      quantity: i.quantity,
    })),
    addressId: raw.address,
    totalAmount: raw.total_amount,
    orderedAt: raw.ordered_at,
  };
}

export async function listOrders(_userId: string): Promise<OrderSummary[]> {
  const raw = await fetchAllPages<RawOrderSummary>("/orders/");
  return raw
    .map(toOrderSummary)
    .sort((a, b) => new Date(b.orderedAt).getTime() - new Date(a.orderedAt).getTime());
}

export async function getOrder(_userId: string, orderId: string): Promise<Order> {
  const raw = await apiRequest<RawOrderDetail>(`/orders/${orderId}/`);
  return toOrder(raw);
}

export interface CheckoutInput {
  userId: string;
  addressId: string;
  // NOTE: OrderViewSet.create() には決済（カード情報）に関するフィールドが
  // 一切存在しない。POST /api/v1/orders/ は { address_id } のみを受け取り、
  // 注文はサーバー側に保持されているカート内容から作成される。
  // カード情報はUIの入力欄として残しているが、このAPIには送信していない
  // （デモ用の見た目のみ。support: Payment.method には固定で "credit_card" が入る）。
  cardNumber?: string;
  cardExpiry?: string;
  cardCvc?: string;
}

export async function checkout(input: CheckoutInput): Promise<Order> {
  // OrderViewSet.create() は address_id を読み取り、在庫不足時は409、
  // カートが空の場合は400を返す（catchは呼び出し元でエラーメッセージ表示に利用）
  const raw = await apiRequest<RawOrderDetail>("/orders/", {
    method: "POST",
    body: { address_id: input.addressId },
  });
  return toOrder(raw);
}

export async function cancelOrder(_userId: string, orderId: string): Promise<Order> {
  // OrderViewSet.cancel() は OrderDetailSerializer（items等を含む詳細）を
  // そのまま返すため、キャンセル後に改めて詳細を取得し直す必要はない。
  const raw = await apiRequest<RawOrderDetail>(`/orders/${orderId}/cancel/`, {
    method: "POST",
  });
  return toOrder(raw);
}

// ------------------------------------------------------------------
// 管理者向け注文管理: OrderViewSet は管理者(role=admin)であれば
// get_queryset() が自動的に全会員の注文を返すため、会員向けと同じ
// エンドポイントをそのまま利用できる。ステータス更新のみ管理者専用の
// PATCH /orders/{id}/status/ を使う。
//
// NOTE: OrderSummary/OrderDetailのシリアライザには会員を特定する
// フィールド（user_email等）が無いため、注文一覧・詳細に「どの会員の
// 注文か」は表示できない。必要であればバックエンド側のシリアライザに
// user関連のフィールド追加を検討してください。
// ------------------------------------------------------------------

export async function listAllOrders(): Promise<OrderSummary[]> {
  const raw = await fetchAllPages<RawOrderSummary>("/orders/");
  return raw
    .map(toOrderSummary)
    .sort((a, b) => new Date(b.orderedAt).getTime() - new Date(a.orderedAt).getTime());
}

export async function getOrderAdmin(orderId: string): Promise<Order> {
  const raw = await apiRequest<RawOrderDetail>(`/orders/${orderId}/`);
  return toOrder(raw);
}

export async function updateOrderStatus(
  orderId: string,
  newStatus: OrderStatus
): Promise<Order> {
  const raw = await apiRequest<RawOrderDetail>(`/orders/${orderId}/status/`, {
    method: "PATCH",
    body: { status: newStatus },
  });
  return toOrder(raw);
}
