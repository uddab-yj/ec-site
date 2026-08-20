// 管理者向け会員管理・ダッシュボード集計
import { apiRequest, fetchAllPages } from "./httpClient";
import { listAllOrders } from "./orders";
import { listAdminProducts } from "./products";

// ------------------------------------------------------------------
// 会員管理: AdminUserViewSet（accounts）を利用する。
// ------------------------------------------------------------------

interface RawAdminUser {
  id: string;
  email: string;
  first_name: string;
  phone_number: string;
  is_active: boolean;
  created_at: string;
}

export interface MemberView {
  id: string;
  email: string;
  name: string;
  phoneNumber: string;
  isSuspended: boolean;
  createdAt: string;
}

function toMemberView(raw: RawAdminUser): MemberView {
  return {
    id: raw.id,
    email: raw.email,
    name: raw.first_name || raw.email,
    phoneNumber: raw.phone_number,
    // is_active=false（ログイン不可）の状態を「停止中」として表示する
    isSuspended: !raw.is_active,
    createdAt: raw.created_at,
  };
}

export async function listMembers(): Promise<MemberView[]> {
  const raw = await fetchAllPages<RawAdminUser>("/admin/users/");
  return raw.map(toMemberView);
}

export async function toggleMemberSuspension(
  userId: string,
  currentlySuspended: boolean
): Promise<MemberView> {
  const raw = await apiRequest<RawAdminUser>(`/admin/users/${userId}/`, {
    method: "PATCH",
    body: { is_active: currentlySuspended },
  });
  return toMemberView(raw);
}

// ------------------------------------------------------------------
// ダッシュボード集計: 専用APIは無いため、注文一覧・会員一覧・商品一覧
// （いずれも実装済み）からフロント側で集計する。
// NOTE: 注文のシリアライザに会員を特定する情報が無いため、
// 「直近の注文」に会員名は表示していない。
// ------------------------------------------------------------------

export interface DashboardSummary {
  totalSales: number;
  totalOrders: number;
  totalMembers: number;
  pendingOrders: number;
  lowStockProducts: { id: string; name: string; stockQuantity: number }[];
  salesByDay: { date: string; amount: number }[];
  recentOrders: {
    id: string;
    totalAmount: number;
    status: string;
    orderedAt: string;
  }[];
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const [orders, members, productsResult] = await Promise.all([
    listAllOrders(),
    listMembers(),
    listAdminProducts({ pageSize: 200 }),
  ]);

  const validOrders = orders.filter((o) => o.status !== "cancelled");

  const salesByDayMap = new Map<string, number>();
  for (const o of validOrders) {
    const date = o.orderedAt.slice(0, 10);
    salesByDayMap.set(date, (salesByDayMap.get(date) ?? 0) + o.totalAmount);
  }
  const salesByDay = Array.from(salesByDayMap.entries())
    .map(([date, amount]) => ({ date, amount }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const recentOrders = orders
    .slice()
    .sort((a, b) => new Date(b.orderedAt).getTime() - new Date(a.orderedAt).getTime())
    .slice(0, 5)
    .map((o) => ({
      id: o.id,
      totalAmount: o.totalAmount,
      status: o.status,
      orderedAt: o.orderedAt,
    }));

  return {
    totalSales: validOrders.reduce((sum, o) => sum + o.totalAmount, 0),
    totalOrders: validOrders.length,
    totalMembers: members.length,
    pendingOrders: orders.filter((o) => o.status === "pending" || o.status === "paid").length,
    lowStockProducts: productsResult.items
      .filter((p) => p.stockQuantity <= 10 && p.isPublished)
      .map((p) => ({ id: p.id, name: p.name, stockQuantity: p.stockQuantity })),
    salesByDay,
    recentOrders,
  };
}
