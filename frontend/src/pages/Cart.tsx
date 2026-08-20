import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useCart } from "../hooks/useCart";
import { useToast } from "../hooks/useToast";
import { Button } from "../components/ui/Button";
import { EmptyState, PriceText, Spinner } from "../components/ui/Misc";

export function CartPage() {
  const { user } = useAuth();
  const cart = useCart();
  const { push } = useToast();
  const navigate = useNavigate();
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setLoadError(null);
    cart.fetch(user.id).catch((err) => {
      const message = err instanceof Error ? err.message : "カートの取得に失敗しました";
      setLoadError(message);
      push(message, "error");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (!user) return null;
  if (cart.isLoading) return <Spinner />;

  if (loadError) {
    return (
      <EmptyState
        title="カートを読み込めませんでした"
        description={loadError}
      />
    );
  }

  if (cart.items.length === 0) {
    return (
      <EmptyState
        title="カートに商品がありません"
        description="気になる商品を探してみましょう。"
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
      <p className="mb-8 font-display text-3xl text-ink">カート</p>

      <ul className="divide-y divide-line border-y border-line">
        {cart.items.map((item) => (
          <li key={item.id} className="flex gap-4 py-5">
            <Link to={`/products/${item.productId}`} className="h-24 w-20 shrink-0 overflow-hidden bg-paper-dim">
              <img
                src={item.product.thumbnailUrl}
                alt={item.product.name}
                className="h-full w-full object-cover"
              />
            </Link>
            <div className="flex flex-1 flex-col justify-between">
              <div className="flex justify-between gap-3">
                <Link to={`/products/${item.productId}`} className="text-sm text-ink hover:underline">
                  {item.product.name}
                </Link>
                <button
                  onClick={() => cart.remove(user.id, item.id).catch(() => push("削除に失敗しました", "error"))}
                  className="text-ink-soft hover:text-rust"
                  aria-label="削除"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center border border-line">
                  <button
                    className="p-1.5 disabled:opacity-30"
                    disabled={item.quantity <= 1}
                    onClick={() => cart.updateQuantity(user.id, item.id, item.quantity - 1)}
                  >
                    <Minus size={12} />
                  </button>
                  <span className="w-8 text-center text-xs font-mono">{item.quantity}</span>
                  <button
                    className="p-1.5 disabled:opacity-30"
                    disabled={!item.product.inStock}
                    onClick={() => cart.updateQuantity(user.id, item.id, item.quantity + 1)}
                  >
                    <Plus size={12} />
                  </button>
                </div>
                <PriceText value={item.subtotal} className="text-sm" />
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-8 flex flex-col items-end gap-4">
        <div className="flex items-baseline gap-3">
          <span className="text-sm text-ink-soft">合計</span>
          <PriceText value={cart.totalAmount} className="text-2xl text-ink" />
        </div>
        <Button size="lg" onClick={() => navigate("/checkout")}>
          レジに進む
        </Button>
      </div>
    </div>
  );
}
