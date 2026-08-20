import { apiRequest } from "./httpClient";
import { getProductSummaryById } from "./products";
import type { CartItemView, ProductSummary } from "../types";

// ------------------------------------------------------------------
// カートAPI: 実際のレスポンスをコンソールログで確認した結果、
// CartItemSerializer は入れ子の product オブジェクトではなく、
//   { id, product_id, product_name, unit_price, quantity, ... }
// というフラットな形で返すことが判明した（以前の実装は存在しない
// raw.product を参照しており、これが「カートが空に見える」不具合の原因だった）。
//
// product_name / unit_price はカート項目のレスポンスに含まれているため
// そのまま使えるが、サムネイル画像等は含まれないため、表示用に商品詳細を
// 別途取得して補っている。万一その取得に失敗しても、カート自体は
// 商品名・価格だけで最低限表示できるようフォールバックしている。
// ------------------------------------------------------------------

interface RawCartItem {
  id: string;
  product_id: string;
  product_name: string;
  unit_price: number;
  quantity: number;
}

interface RawCart {
  id?: string;
  items?: RawCartItem[];
}

async function toCartItemView(raw: RawCartItem): Promise<CartItemView | null> {
  if (!raw.product_id) {
    // eslint-disable-next-line no-console
    console.error("カート項目に product_id がありません", raw);
    return null;
  }

  let product: ProductSummary;
  try {
    // サムネイル・在庫状況・評価を補うため商品詳細を取得する
    product = await getProductSummaryById(raw.product_id);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn(
      "商品詳細の取得に失敗したため、カート項目の情報だけで表示します",
      raw,
      err
    );
    product = {
      id: raw.product_id,
      name: raw.product_name,
      price: raw.unit_price,
      thumbnailUrl: "",
      inStock: true,
      averageRating: 0,
    };
  }

  return {
    id: raw.id,
    productId: raw.product_id,
    quantity: raw.quantity,
    product,
    subtotal: product.price * raw.quantity,
  };
}

async function fetchCartView(): Promise<CartItemView[]> {
  const raw = await apiRequest<RawCart | RawCartItem[]>("/cart/");
  const items = Array.isArray(raw) ? raw : raw.items ?? [];
  if (items.length === 0) {
    // eslint-disable-next-line no-console
    console.warn("GET /cart/ の応答に商品が含まれていません。生データ:", raw);
  }
  const resolved = await Promise.all(items.map(toCartItemView));
  return resolved.filter((v): v is CartItemView => v !== null);
}

export async function getCart(_userId: string): Promise<CartItemView[]> {
  return fetchCartView();
}

export async function addToCart(
  _userId: string,
  productId: string,
  quantity: number
): Promise<CartItemView[]> {
  // CartViewSet.add_item() は product_id / quantity を読み取る
  await apiRequest("/cart/items/", {
    method: "POST",
    body: { product_id: productId, quantity },
  });
  return fetchCartView();
}

export async function updateCartQuantity(
  _userId: string,
  cartItemId: string,
  quantity: number
): Promise<CartItemView[]> {
  if (quantity <= 0) {
    return removeFromCart(_userId, cartItemId);
  }
  // detail=True のアクションのため {cartItemId} はカート項目IDで確定している
  await apiRequest(`/cart/${cartItemId}/items/`, {
    method: "PATCH",
    body: { quantity },
  });
  return fetchCartView();
}

export async function removeFromCart(
  _userId: string,
  cartItemId: string
): Promise<CartItemView[]> {
  await apiRequest(`/cart/${cartItemId}/items/`, { method: "DELETE" });
  return fetchCartView();
}

export async function clearCart(_userId: string): Promise<void> {
  const items = await fetchCartView();
  await Promise.all(items.map((i) => removeFromCart(_userId, i.id)));
}
