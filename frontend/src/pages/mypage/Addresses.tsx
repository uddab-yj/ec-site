import { useEffect, useState } from "react";
import { Plus, Star, Trash2 } from "lucide-react";
import {
  createAddress,
  deleteAddress,
  listAddresses,
  updateAddress,
  type AddressInput,
} from "../../api/addresses";
import type { Address } from "../../types";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Field";
import { Spinner } from "../../components/ui/Misc";

const EMPTY: AddressInput = {
  recipientName: "",
  postalCode: "",
  prefecture: "",
  city: "",
  town: "",
  blockNumber: "",
  buildingName: "",
  roomNumber: "",
  isDefault: false,
};

export function AddressesPage() {
  const { user } = useAuth();
  const { push } = useToast();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Address | "new" | null>(null);

  useEffect(() => {
    if (!user) return;
    listAddresses(user.id)
      .then((list) => {
        setAddresses(list);
        setLoading(false);
      })
      .catch((err) => {
        setLoading(false);
        push(err instanceof Error ? err.message : "配送先の取得に失敗しました", "error");
      });
  }, [user, push]);

  if (!user) return null;
  if (loading) return <Spinner />;

  async function handleDelete(id: string) {
    if (!confirm("この住所を削除しますか？")) return;
    await deleteAddress(user!.id, id);
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    push("削除しました", "success");
  }

  return (
    <div>
      <div className="space-y-3">
        {addresses.map((a) => (
          <div key={a.id} className="flex items-start justify-between gap-3 border border-line p-4 text-sm">
            <div>
              <div className="mb-1 flex items-center gap-2">
                <p className="font-medium">{a.recipientName} 様</p>
                {a.isDefault && (
                  <span className="flex items-center gap-1 text-[10px] text-gold">
                    <Star size={11} className="fill-gold" /> デフォルト
                  </span>
                )}
              </div>
              <p className="text-ink-soft">
                〒{a.postalCode} {a.prefecture}{a.city}{a.town}
                {a.blockNumber} {a.buildingName} {a.roomNumber}
              </p>
            </div>
            <div className="flex shrink-0 gap-3 text-xs">
              <button className="text-forest" onClick={() => setEditing(a)}>
                編集
              </button>
              <button className="text-rust" onClick={() => handleDelete(a.id)}>
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing === null ? (
        <button
          onClick={() => setEditing("new")}
          className="mt-4 flex items-center gap-1.5 text-xs text-forest"
        >
          <Plus size={14} /> 新しい住所を追加
        </button>
      ) : (
        <AddressForm
          userId={user.id}
          initial={editing === "new" ? EMPTY : editing}
          addressId={editing === "new" ? undefined : editing.id}
          onSaved={(a) => {
            setAddresses((prev) => {
              const withoutOld = prev.filter((x) => x.id !== a.id);
              const cleared = a.isDefault
                ? withoutOld.map((x) => ({ ...x, isDefault: false }))
                : withoutOld;
              return [a, ...cleared];
            });
            setEditing(null);
            push("保存しました", "success");
          }}
          onCancel={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function AddressForm({
  userId,
  initial,
  addressId,
  onSaved,
  onCancel,
}: {
  userId: string;
  initial: AddressInput;
  addressId?: string;
  onSaved: (a: Address) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const { push } = useToast();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const result = addressId
        ? await updateAddress(userId, addressId, form)
        : await createAddress(userId, form);
      onSaved(result);
    } catch (err) {
      push(err instanceof Error ? err.message : "保存に失敗しました", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-4 max-w-sm space-y-3 border border-line bg-cream p-4">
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
      />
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
      <label className="flex items-center gap-2 text-xs">
        <input
          type="checkbox"
          checked={form.isDefault}
          onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
        />
        デフォルトの配送先にする
      </label>
      <div className="flex gap-3 pt-1">
        <Button type="submit" size="sm" isLoading={saving}>
          保存する
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          キャンセル
        </Button>
      </div>
    </form>
  );
}
