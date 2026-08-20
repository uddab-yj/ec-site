import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listOrders } from "../api/orders";
import { ORDER_STATUS_LABEL, type OrderSummary } from "../types";
import { useAuth } from "../hooks/useAuth";
import { EmptyState, PriceText, Spinner, StatusBadge } from "../components/ui/Misc";
import { Button } from "../components/ui/Button";
import { useToast } from "../hooks/useToast";

export function OrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const { push } = useToast();

  useEffect(() => {
    if (!user) return;
    listOrders(user.id)
      .then((list) => {
        setOrders(list);
        setLoading(false);
      })
      .catch((err) => {
        setLoading(false);
        push(err instanceof Error ? err.message : "注文履歴の取得に失敗しました", "error");
      });
  }, [user, push]);

  if (!user || loading) return <Spinner />;

  if (orders.length === 0) {
    return (
      <EmptyState
        title="注文履歴がありません"
        action={
          <Link to="/products">
            <Button>商品を見る</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <p className="mb-8 font-display text-3xl text-ink">注文履歴</p>
      <ul className="space-y-4">
        {orders.map((o) => (
          <li key={o.id}>
            <Link
              to={`/orders/${o.id}`}
              className="flex items-center justify-between gap-4 border border-line p-4 text-sm hover:border-ink"
            >
              <div>
                <p className="mb-1 font-mono text-xs text-ink-soft">
                  注文番号: {o.id}
                </p>
                <p className="text-ink-soft">
                  {new Date(o.orderedAt).toLocaleDateString("ja-JP")}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <PriceText value={o.totalAmount} />
                <StatusBadge status={o.status} label={ORDER_STATUS_LABEL[o.status]} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
