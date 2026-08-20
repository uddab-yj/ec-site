import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { listAddresses, createAddress } from "../api/addresses";
import { checkout } from "../api/orders";
import type { Address } from "../types";
import { useAuth } from "../hooks/useAuth";
import { useCart } from "../hooks/useCart";
import { useToast } from "../hooks/useToast";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Field";
import { PriceText, Spinner } from "../components/ui/Misc";
import clsx from "clsx";
import { Plus } from "lucide-react";

export function CheckoutPage() {
  const { user } = useAuth();
  const cart = useCart();
  const { push } = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);

  const [card, setCard] = useState({ number: "", expiry: "", cvc: "", name: "" });

  useEffect(() => {
    if (!user) return;
    listAddresses(user.id)
      .then((list) => {
        setAddresses(list);
        const def = list.find((a) => a.isDefault) ?? list[0];
        if (def) setSelectedAddressId(def.id);
        else setShowNewAddress(true);
        setLoading(false);
      })
      .catch((err) => {
        setLoading(false);
        push(err instanceof Error ? err.message : "配送先の取得に失敗しました", "error");
      });
    if (cart.items.length === 0) {
      cart.fetch(user.id).catch((err) => {
        push(err instanceof Error ? err.message : "カートの取得に失敗しました", "error");
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function handlePlaceOrder() {
    if (!user || !selectedAddressId) {
      push("配送先を選択してください", "error");
      return;
    }
    setPlacing(true);
    try {
      // NOTE: バックエンドAPIに決済情報を送信する項目は存在しないため、
      // カード入力欄はデモ表示用に残しつつ、実際には address のみを送信している。
      const order = await checkout({
        userId: user.id,
        addressId: selectedAddressId,
      });
      cart.clear();
      push("ご注文が完了しました", "success");
      navigate(`/orders/${order.id}`);
    } catch (e) {
      push(e instanceof Error ? e.message : "注文処理に失敗しました", "error");
    } finally {
      setPlacing(false);
    }
  }

  if (!user || loading) return <Spinner />;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <p className="mb-8 font-display text-3xl text-ink">ご注文手続き</p>

      <div className="grid gap-10 md:grid-cols-[1.4fr_1fr]">
        <div className="space-y-10">
          <section>
            <p className="mb-4 text-sm font-medium">配送先</p>
            <div className="space-y-3">
              {addresses.map((a) => (
                <label
                  key={a.id}
                  className={clsx(
                    "block cursor-pointer border p-4 text-sm",
                    selectedAddressId === a.id ? "border-ink" : "border-line"
                  )}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      className="mt-1"
                      checked={selectedAddressId === a.id}
                      onChange={() => setSelectedAddressId(a.id)}
                    />
                    <div>
                      <p className="font-medium">{a.recipientName} 様</p>
                      <p className="text-ink-soft">
                        〒{a.postalCode} {a.prefecture}{a.city}{a.town}
                        {a.blockNumber} {a.buildingName} {a.roomNumber}
                      </p>
                    </div>
                  </div>
                </label>
              ))}
            </div>
            {!showNewAddress ? (
              <button
                onClick={() => setShowNewAddress(true)}
                className="mt-3 flex items-center gap-1.5 text-xs text-forest"
              >
                <Plus size={14} /> 新しい配送先を追加
              </button>
            ) : (
              <NewAddressForm
                userId={user.id}
                onCreated={(a) => {
                  setAddresses((prev) => [a, ...prev]);
                  setSelectedAddressId(a.id);
                  setShowNewAddress(false);
                }}
                onCancel={() => setShowNewAddress(false)}
              />
            )}
          </section>

          <section>
            <p className="mb-4 text-sm font-medium">お支払い情報（デモ用ダミー入力）</p>
            <div className="space-y-3">
              <Input
                label="カード名義"
                required
                value={card.name}
                onChange={(e) => setCard({ ...card, name: e.target.value })}
                placeholder="TARO YAMADA"
              />
              <Input
                label="カード番号"
                required
                value={card.number}
                onChange={(e) => setCard({ ...card, number: e.target.value })}
                placeholder="4242 4242 4242 4242"
                inputMode="numeric"
              />
              <div className="flex gap-3">
                <Input
                  label="有効期限"
                  required
                  value={card.expiry}
                  onChange={(e) => setCard({ ...card, expiry: e.target.value })}
                  placeholder="MM/YY"
                />
                <Input
                  label="セキュリティコード"
                  required
                  value={card.cvc}
                  onChange={(e) => setCard({ ...card, cvc: e.target.value })}
                  placeholder="123"
                  inputMode="numeric"
                />
              </div>
              <p className="text-xs text-ink-soft">
                ※本フォームはデモです。カード情報は自社サーバーに送信・保存されません。
              </p>
            </div>
          </section>
        </div>

        <aside className="h-fit border border-line p-5">
          <p className="mb-4 text-sm font-medium">ご注文内容</p>
          <ul className="mb-4 space-y-2 text-sm">
            {cart.items.map((item) => (
              <li key={item.id} className="flex justify-between text-ink-soft">
                <span className="truncate pr-2">
                  {item.product.name} × {item.quantity}
                </span>
                <PriceText value={item.subtotal} />
              </li>
            ))}
          </ul>
          <div className="flex justify-between border-t border-line pt-3 text-base">
            <span>合計</span>
            <PriceText value={cart.totalAmount} />
          </div>
          <Button
            size="lg"
            className="mt-6 w-full"
            onClick={handlePlaceOrder}
            isLoading={placing}
            disabled={cart.items.length === 0}
          >
            注文を確定する
          </Button>
        </aside>
      </div>
    </div>
  );
}

function NewAddressForm({
  userId,
  onCreated,
  onCancel,
}: {
  userId: string;
  onCreated: (a: Address) => void;
  onCancel: () => void;
}) {
  const { push } = useToast();
  const [form, setForm] = useState({
    recipientName: "",
    postalCode: "",
    prefecture: "",
    city: "",
    town: "",
    blockNumber: "",
    buildingName: "",
    roomNumber: "",
  });
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const address = await createAddress(userId, { ...form, isDefault: false });
      onCreated(address);
    } catch (err) {
      push(err instanceof Error ? err.message : "登録に失敗しました", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-4 space-y-3 border border-line bg-cream p-4">
      <Input
        label="お届け先氏名"
        required
        value={form.recipientName}
        onChange={(e) => setForm({ ...form, recipientName: e.target.value })}
      />
      <Input
        label="郵便番号"
        required
        value={form.postalCode}
        onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
        placeholder="150-0001"
      />
      <div className="flex gap-3">
        <Input
          label="都道府県"
          required
          value={form.prefecture}
          onChange={(e) => setForm({ ...form, prefecture: e.target.value })}
        />
        <Input
          label="市区町村"
          required
          value={form.city}
          onChange={(e) => setForm({ ...form, city: e.target.value })}
        />
      </div>
      <Input
        label="町名"
        required
        value={form.town}
        onChange={(e) => setForm({ ...form, town: e.target.value })}
      />
      <Input
        label="番地"
        required
        value={form.blockNumber}
        onChange={(e) => setForm({ ...form, blockNumber: e.target.value })}
      />
      <Input
        label="建物名"
        value={form.buildingName}
        onChange={(e) => setForm({ ...form, buildingName: e.target.value })}
      />
      <Input
        label="部屋番号"
        value={form.roomNumber}
        onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
      />
      <div className="flex gap-3 pt-1">
        <Button type="submit" size="sm" isLoading={saving}>
          この住所を使う
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          キャンセル
        </Button>
      </div>
    </form>
  );
}
