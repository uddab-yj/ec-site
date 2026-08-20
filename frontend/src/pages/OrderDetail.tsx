import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { cancelOrder, getOrder } from "../api/orders";
import { listAddresses } from "../api/addresses";
import { ORDER_STATUS_LABEL, type Address, type Order } from "../types";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { Button } from "../components/ui/Button";
import { PriceText, Spinner, StatusBadge } from "../components/ui/Misc";

const STEPS: Order["status"][] = ["pending", "paid", "preparing", "shipped"];

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();

  const [order, setOrder] = useState<Order | null>(null);
  const [address, setAddress] = useState<Address | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!user || !id) return;
    Promise.all([getOrder(user.id, id), listAddresses(user.id)])
      .then(([o, addrs]) => {
        setOrder(o);
        // NOTE: 注文詳細APIの address フィールドは住所IDの参照のみのため、
        // 会員の住所一覧と突き合わせて表示している。
        // 注文当時の住所が編集・削除されていた場合は正しく表示できない可能性がある。
        setAddress(addrs.find((a) => a.id === o.addressId) ?? null);
        setLoading(false);
      })
      .catch((err) => {
        setLoading(false);
        push(err instanceof Error ? err.message : "注文情報の取得に失敗しました", "error");
        navigate("/orders");
      });
  }, [user, id, push, navigate]);

  async function handleCancel() {
    if (!user || !order) return;
    if (!confirm("この注文をキャンセルしますか？")) return;
    setCancelling(true);
    try {
      const updated = await cancelOrder(user.id, order.id);
      setOrder(updated);
      push("注文をキャンセルしました", "success");
    } catch (e) {
      push(e instanceof Error ? e.message : "キャンセルに失敗しました", "error");
    } finally {
      setCancelling(false);
    }
  }

  if (loading || !order) return <Spinner />;

  const canCancel = order.status === "pending" || order.status === "paid" || order.status === "preparing";
  const stepIndex = STEPS.indexOf(order.status);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <button onClick={() => navigate("/orders")} className="mb-6 text-xs text-ink-soft underline">
        ← 注文履歴に戻る
      </button>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-display text-2xl text-ink">注文詳細</p>
          <p className="font-mono text-xs text-ink-soft">{order.id}</p>
        </div>
        <StatusBadge status={order.status} label={ORDER_STATUS_LABEL[order.status]} />
      </div>

      {order.status !== "cancelled" && (
        <ol className="mb-10 flex items-center">
          {STEPS.map((s, i) => (
            <li key={s} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center gap-1.5">
                <div
                  className={`h-2.5 w-2.5 rounded-full ${
                    i <= stepIndex ? "bg-forest" : "bg-line"
                  }`}
                />
                <span className="whitespace-nowrap text-[10px] text-ink-soft">
                  {ORDER_STATUS_LABEL[s]}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`mx-1 h-px flex-1 ${i < stepIndex ? "bg-forest" : "bg-line"}`} />
              )}
            </li>
          ))}
        </ol>
      )}

      <section className="mb-8 border border-line p-5 text-sm">
        <p className="mb-3 font-medium">配送先</p>
        {address ? (
          <p className="text-ink-soft">
            {address.recipientName} 様<br />
            〒{address.postalCode} {address.prefecture}{address.city}{address.town}
            {address.blockNumber} {address.buildingName} {address.roomNumber}
          </p>
        ) : (
          <p className="text-ink-soft">住所情報を取得できませんでした</p>
        )}
      </section>

      <section className="mb-8">
        <p className="mb-3 text-sm font-medium">注文内容</p>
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
        <div className="mt-3 flex justify-between text-base">
          <span>合計</span>
          <PriceText value={order.totalAmount} />
        </div>
      </section>

      {canCancel && (
        <Button variant="danger" onClick={handleCancel} isLoading={cancelling}>
          注文をキャンセルする
        </Button>
      )}
    </div>
  );
}
