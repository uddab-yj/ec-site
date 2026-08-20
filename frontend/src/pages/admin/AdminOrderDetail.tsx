import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getOrderAdmin, updateOrderStatus } from "../../api/orders";
import { ORDER_STATUS_LABEL, type Order, type OrderStatus } from "../../types";
import { AdminPageHeader, AdminSection } from "../../components/layout/AdminPageHeader";
import { PriceText, Spinner, StatusBadge } from "../../components/ui/Misc";
import { Select } from "../../components/ui/Field";
import { useToast } from "../../hooks/useToast";

const STATUS_OPTIONS: OrderStatus[] = ["pending", "paid", "preparing", "shipped", "cancelled"];

export function AdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { push } = useToast();
  const [order, setOrder] = useState<Order | null>(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (!id) return;
    getOrderAdmin(id).catch((err) => {
      push(err instanceof Error ? err.message : "注文の取得に失敗しました", "error");
      navigate("/admin/orders");
    }).then((o) => {
      if (o) setOrder(o);
    });
  }, [id, navigate, push]);

  if (!order) return <Spinner />;

  async function handleStatusChange(status: OrderStatus) {
    setUpdating(true);
    try {
      const updated = await updateOrderStatus(order!.id, status);
      setOrder(updated);
      push("ステータスを更新しました", "success");
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div>
      <AdminPageHeader title="注文詳細" description={order.id} />
      <AdminSection>
        <button onClick={() => navigate("/admin/orders")} className="mb-4 text-xs text-ink-soft underline">
          ← 注文一覧に戻る
        </button>

        <div className="max-w-2xl space-y-6">
          <div className="flex items-center gap-4 border border-line p-4">
            <StatusBadge status={order.status} label={ORDER_STATUS_LABEL[order.status]} />
            <Select
              value={order.status}
              onChange={(e) => handleStatusChange(e.target.value as OrderStatus)}
              disabled={updating}
              className="!w-auto !py-1.5 text-xs"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {ORDER_STATUS_LABEL[s]}に変更
                </option>
              ))}
            </Select>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">注文内容</p>
            <ul className="divide-y divide-line border-y border-line text-sm">
              {order.items.map((item, i) => (
                <li key={`${item.productId}-${i}`} className="flex justify-between py-3">
                  <span>
                    {item.productNameSnapshot} × {item.quantity}
                  </span>
                  <PriceText value={item.unitPriceSnapshot * item.quantity} />
                </li>
              ))}
            </ul>
            <div className="mt-2 flex justify-between text-base">
              <span>合計</span>
              <PriceText value={order.totalAmount} />
            </div>
          </div>
        </div>
      </AdminSection>
    </div>
  );
}
