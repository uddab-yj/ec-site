import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import { getDashboardSummary, type DashboardSummary } from "../../api/admin";
import { ORDER_STATUS_LABEL } from "../../types";
import { AdminPageHeader, AdminSection } from "../../components/layout/AdminPageHeader";
import { PriceText, Spinner, StatusBadge } from "../../components/ui/Misc";
import { useToast } from "../../hooks/useToast";

export function AdminDashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const { push } = useToast();

  useEffect(() => {
    getDashboardSummary()
      .then(setSummary)
      .catch((err) => {
        push(err instanceof Error ? err.message : "集計データの取得に失敗しました", "error");
      });
  }, [push]);

  if (!summary) return <Spinner />;

  const maxSales = Math.max(1, ...summary.salesByDay.map((d) => d.amount));

  return (
    <div>
      <AdminPageHeader title="ダッシュボード" description="売上と注文の概況" />
      <AdminSection>
        <div className="grid gap-4 sm:grid-cols-4">
          <StatCard label="総売上" value={<PriceText value={summary.totalSales} />} />
          <StatCard label="総注文数" value={`${summary.totalOrders}件`} />
          <StatCard label="会員数" value={`${summary.totalMembers}名`} />
          <StatCard label="要対応の注文" value={`${summary.pendingOrders}件`} />
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[2fr_1fr]">
          <div className="border border-line p-5">
            <p className="mb-4 text-sm font-medium">日別売上</p>
            {summary.salesByDay.length === 0 ? (
              <p className="text-sm text-ink-soft">データがありません</p>
            ) : (
              <div className="flex items-end gap-2" style={{ height: 160 }}>
                {summary.salesByDay.map((d) => (
                  <div key={d.date} className="flex flex-1 flex-col items-center gap-2">
                    <div
                      className="w-full bg-forest/80"
                      style={{ height: `${(d.amount / maxSales) * 130 + 4}px` }}
                      title={`¥${d.amount.toLocaleString()}`}
                    />
                    <span className="text-[9px] text-ink-soft">{d.date.slice(5)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border border-line p-5">
            <p className="mb-4 flex items-center gap-1.5 text-sm font-medium">
              <AlertTriangle size={14} className="text-gold" /> 在庫少の商品
            </p>
            {summary.lowStockProducts.length === 0 ? (
              <p className="text-sm text-ink-soft">在庫は十分です</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {summary.lowStockProducts.map((p) => (
                  <li key={p.id} className="flex justify-between">
                    <Link to="/admin/products" className="truncate pr-2 hover:underline">
                      {p.name}
                    </Link>
                    <span className="shrink-0 text-rust">残{p.stockQuantity}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="mt-6 border border-line">
          <p className="border-b border-line px-5 py-3 text-sm font-medium">最近の注文</p>
          <table className="w-full text-sm">
            <tbody>
              {summary.recentOrders.map((o) => (
                <tr key={o.id} className="border-b border-line last:border-0">
                  <td className="px-5 py-3 font-mono text-xs text-ink-soft">{o.id}</td>
                  <td className="px-5 py-3">
                    <PriceText value={o.totalAmount} />
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={o.status} label={ORDER_STATUS_LABEL[o.status as keyof typeof ORDER_STATUS_LABEL]} />
                  </td>
                  <td className="px-5 py-3 text-xs text-ink-soft">
                    {new Date(o.orderedAt).toLocaleDateString("ja-JP")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminSection>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="border border-line p-5">
      <p className="mb-2 text-xs text-ink-soft">{label}</p>
      <p className="font-display text-2xl text-ink">{value}</p>
    </div>
  );
}
