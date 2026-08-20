import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listAllOrders } from "../../api/orders";
import { ORDER_STATUS_LABEL, type OrderStatus, type OrderSummary } from "../../types";
import { AdminPageHeader, AdminSection } from "../../components/layout/AdminPageHeader";
import { PriceText, Spinner, StatusBadge } from "../../components/ui/Misc";
import { Select } from "../../components/ui/Field";
import { useToast } from "../../hooks/useToast";

export function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "">("");
  const { push } = useToast();

  useEffect(() => {
    listAllOrders()
      .then((list) => {
        setOrders(list);
        setLoading(false);
      })
      .catch((err) => {
        setLoading(false);
        push(err instanceof Error ? err.message : "注文の取得に失敗しました", "error");
      });
  }, [push]);

  const filtered = statusFilter ? orders.filter((o) => o.status === statusFilter) : orders;

  return (
    <div>
      <AdminPageHeader
        title="注文管理"
        description={`${filtered.length}件の注文`}
        action={
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as OrderStatus | "")}
            className="!py-1.5 text-xs"
          >
            <option value="">すべてのステータス</option>
            {Object.entries(ORDER_STATUS_LABEL).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
        }
      />
      <AdminSection>
        {loading ? (
          <Spinner />
        ) : (
          <div className="overflow-x-auto border border-line">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-line bg-cream text-left text-xs text-ink-soft">
                  <th className="px-4 py-3 font-medium">注文番号</th>
                  <th className="px-4 py-3 font-medium">注文日</th>
                  <th className="px-4 py-3 font-medium">金額</th>
                  <th className="px-4 py-3 font-medium">ステータス</th>
                  <th className="px-4 py-3 font-medium text-right">詳細</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3 font-mono text-xs">{o.id}</td>
                    <td className="px-4 py-3 text-ink-soft">
                      {new Date(o.orderedAt).toLocaleDateString("ja-JP")}
                    </td>
                    <td className="px-4 py-3">
                      <PriceText value={o.totalAmount} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={o.status} label={ORDER_STATUS_LABEL[o.status]} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link to={`/admin/orders/${o.id}`} className="text-xs text-forest">
                        詳細を見る
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminSection>
    </div>
  );
}
