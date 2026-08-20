import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { updateProfile } from "../../api/auth";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Field";
import clsx from "clsx";

export function MyPageLayout() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <p className="mb-8 font-display text-3xl text-ink">マイページ</p>
      <div className="grid gap-10 md:grid-cols-[160px_1fr]">
        <nav className="flex gap-4 text-sm md:flex-col md:gap-2">
          <NavLink
            to="/mypage"
            end
            className={({ isActive }) =>
              clsx(isActive ? "font-medium text-ink" : "text-ink-soft")
            }
          >
            プロフィール
          </NavLink>
          <NavLink
            to="/mypage/addresses"
            className={({ isActive }) =>
              clsx(isActive ? "font-medium text-ink" : "text-ink-soft")
            }
          >
            配送先住所
          </NavLink>
        </nav>
        <div>
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const { push } = useToast();
  const [form, setForm] = useState({
    name: user?.name ?? "",
    phoneNumber: user?.phoneNumber ?? "",
    password: "",
  });
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateProfile(user!.id, {
        name: form.name,
        phoneNumber: form.phoneNumber,
        password: form.password || undefined,
      });
      setUser(updated);
      setForm({ ...form, password: "" });
      push("プロフィールを更新しました", "success");
    } catch (err) {
      push(err instanceof Error ? err.message : "更新に失敗しました", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="max-w-sm space-y-4">
      <Input label="メールアドレス" value={user.email} disabled />
      <Input
        label="氏名"
        required
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
      />
      <Input
        label="電話番号"
        required
        value={form.phoneNumber}
        onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
      />
      <Input
        label="新しいパスワード"
        type="password"
        hint="変更する場合のみ入力してください"
        value={form.password}
        onChange={(e) => setForm({ ...form, password: e.target.value })}
      />
      <Button type="submit" isLoading={saving}>
        保存する
      </Button>
    </form>
  );
}
