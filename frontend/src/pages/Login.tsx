import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Field";

export function LoginPage() {
  const { login } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const location = useLocation() as { state?: { from?: string } };

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await login(email, password);
      push(`おかえりなさい、${user.name}さん`, "success");
      navigate(user.role === "admin" ? "/admin" : location.state?.from ?? "/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "ログインに失敗しました");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-16 sm:px-6">
      <p className="mb-8 font-display text-3xl text-ink">ログイン</p>

      <form onSubmit={submit} className="space-y-4">
        <Input
          label="メールアドレス"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Input
          label="パスワード"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p className="text-xs text-rust">{error}</p>}
        <Button type="submit" className="w-full" size="lg" isLoading={loading}>
          ログイン
        </Button>
      </form>

      <div className="mt-6 space-y-2 text-xs text-ink-soft">
        <p>会員未登録の方は <Link to="/register" className="text-forest underline">新規登録</Link></p>
      </div>
    </div>
  );
}
