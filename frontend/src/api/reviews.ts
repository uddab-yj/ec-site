import { apiRequest, fetchAllPages } from "./httpClient";
import type { Review } from "../types";
import { listOrders, getOrder } from "./orders";

// ------------------------------------------------------------------
// レビューAPI: ProductViewSet.reviews()（@action）の実装により、
// GET はページネーションなしの配列（ReviewSerializer(many=True)）、
// POST は作成したレビュー1件（ReviewSerializer）をそのまま返すことが確定している。
// 未購入で投稿しようとした場合は403、未ログインの場合は401が返る。
// ただし ReviewSerializer 自体のフィールド名（特にユーザー情報の持ち方）は
// 未確認のため、その部分のみ defensive に受け取っている。
// ------------------------------------------------------------------

interface RawReview {
  id: string;
  user?: string | { id: string; name?: string; email?: string };
  user_id?: string;
  user_name?: string;
  rating: number;
  comment: string;
  created_at?: string;
}

export interface ReviewWithUser extends Review {
  userName: string;
}

function toReview(raw: RawReview): ReviewWithUser {
  const userId =
    typeof raw.user === "object" ? raw.user?.id ?? null : raw.user ?? raw.user_id ?? null;
  const userName =
    (typeof raw.user === "object" ? raw.user?.name : undefined) ?? raw.user_name ?? "ゲスト";
  return {
    id: raw.id,
    userId,
    userName,
    rating: (raw.rating as 1 | 2 | 3 | 4 | 5) ?? 5,
    comment: raw.comment,
    createdAt: raw.created_at ?? new Date().toISOString(),
  };
}

export async function listReviews(productId: string): Promise<ReviewWithUser[]> {
  const raw = await apiRequest<RawReview[]>(`/products/${productId}/reviews/`, {
    auth: false,
  });
  return raw
    .map(toReview)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

// 購入済みかどうかを確認する（レビュー投稿条件）。
// 注文一覧APIは商品明細を含まないため、各注文の詳細を取得して判定する。
export async function hasPurchased(userId: string, productId: string): Promise<boolean> {
  const summaries = await listOrders(userId);
  const targets = summaries.filter((o) => o.status !== "cancelled");
  const details = await Promise.all(targets.map((o) => getOrder(userId, o.id)));
  return details.some((order) => order.items.some((item) => item.productId === productId));
}

export async function hasReviewed(userId: string, productId: string): Promise<boolean> {
  const reviews = await listReviews(productId);
  return reviews.some((r) => r.userId === userId);
}

export async function createReview(input: {
  userId: string;
  productId: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
}): Promise<Review> {
  const raw = await apiRequest<RawReview>(`/products/${input.productId}/reviews/`, {
    method: "POST",
    body: { rating: input.rating, comment: input.comment },
  });
  return toReview(raw);
}

// ------------------------------------------------------------------
// 管理者向けレビュー管理: AdminReviewViewSet を利用する。
// List/Update のみでRetrieveが無いため、非表示切替は呼び出し側が
// 現在のis_hidden値を渡す方式にしている（一覧取得時の値をそのまま使う）。
// ------------------------------------------------------------------

interface RawAdminReview {
  id: string;
  user: string;
  user_name: string;
  product: string;
  product_name: string;
  rating: number;
  comment: string;
  is_hidden: boolean;
  created_at: string;
}

export interface AdminReviewWithUser {
  id: string;
  userId: string;
  userName: string;
  productId: string;
  productName: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  isHidden: boolean;
  createdAt: string;
}

function toAdminReview(raw: RawAdminReview): AdminReviewWithUser {
  return {
    id: raw.id,
    userId: raw.user,
    userName: raw.user_name,
    productId: raw.product,
    productName: raw.product_name,
    rating: (raw.rating as 1 | 2 | 3 | 4 | 5) ?? 5,
    comment: raw.comment,
    isHidden: raw.is_hidden,
    createdAt: raw.created_at,
  };
}

export async function listAllReviews(): Promise<AdminReviewWithUser[]> {
  const raw = await fetchAllPages<RawAdminReview>("/admin/reviews/");
  return raw
    .map(toAdminReview)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function toggleReviewVisibility(
  reviewId: string,
  currentlyHidden: boolean
): Promise<AdminReviewWithUser> {
  const raw = await apiRequest<RawAdminReview>(`/admin/reviews/${reviewId}/`, {
    method: "PATCH",
    body: { is_hidden: !currentlyHidden },
  });
  return toAdminReview(raw);
}
