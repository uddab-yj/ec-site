import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useCart } from "../../hooks/useCart";
import { listCategories } from "../../api/categories";
import type { Category } from "../../types";
import { LogoMark } from "./LogoMark";

export function Header() {
  const { user, logout } = useAuth();
  const { totalQuantity } = useCart();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [keyword, setKeyword] = useState(params.get("q") ?? "");
  const [menuOpen, setMenuOpen] = useState(false);
  const [navCategories, setNavCategories] = useState<Category[]>([]);

  useEffect(() => setKeyword(params.get("q") ?? ""), [params]);

  useEffect(() => {
    listCategories()
      .then((list) => {
        // ヘッダーのナビゲーションには大カテゴリ（親を持たないもの）のみ表示する
        setNavCategories(list.filter((c) => c.parentId === null));
      })
      .catch(() => {
        // ナビゲーションは無くても致命的ではないため、エラーは静かに無視する
        setNavCategories([]);
      });
  }, []);

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    navigate(keyword ? `/products?q=${encodeURIComponent(keyword)}` : "/products");
    setMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:px-6">
        <button
          className="p-1 sm:hidden"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="メニュー"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <Link
          to="/"
          className="flex shrink-0 items-center gap-2 font-display text-xl tracking-tight text-ink sm:text-2xl"
        >
          <LogoMark size={28} className="text-forest" />
          THANGKA ART
        </Link>

        <nav className="hidden items-center gap-6 text-sm text-ink-soft sm:flex">
          {navCategories.map((c) => (
            <Link key={c.id} to={`/products?category=${c.id}`} className="hover:text-ink">
              {c.name}
            </Link>
          ))}
        </nav>

        <form onSubmit={submitSearch} className="ml-auto hidden flex-1 max-w-xs sm:flex">
          <div className="flex w-full items-center gap-2 border border-line bg-cream px-3 py-1.5">
            <Search size={15} className="text-ink-soft" />
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="商品を検索"
              className="w-full bg-transparent text-sm outline-none placeholder:text-ink-soft/60"
            />
          </div>
        </form>

        <div className="ml-auto flex items-center gap-4 sm:ml-0">
          <Link to="/cart" className="relative p-1" aria-label="カート">
            <ShoppingBag size={20} />
            {totalQuantity > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rust px-1 text-[10px] text-cream">
                {totalQuantity}
              </span>
            )}
          </Link>

          {user ? (
            <div className="group relative">
              <button className="flex items-center gap-1.5 p-1 text-sm">
                <User size={20} />
              </button>
              <div className="invisible absolute right-0 top-full w-44 border border-line bg-cream py-1 text-sm opacity-0 shadow-md transition-all group-hover:visible group-hover:opacity-100">
                <p className="border-b border-line px-3 py-2 text-xs text-ink-soft">
                  {user.name} 様
                </p>
                {user.role === "admin" ? (
                  <Link to="/admin" className="block px-3 py-2 hover:bg-paper-dim">
                    管理画面
                  </Link>
                ) : (
                  <>
                    <Link to="/mypage" className="block px-3 py-2 hover:bg-paper-dim">
                      マイページ
                    </Link>
                    <Link to="/orders" className="block px-3 py-2 hover:bg-paper-dim">
                      注文履歴
                    </Link>
                  </>
                )}
                <button
                  onClick={() => {
                    logout();
                    navigate("/");
                  }}
                  className="block w-full px-3 py-2 text-left text-rust hover:bg-paper-dim"
                >
                  ログアウト
                </button>
              </div>
            </div>
          ) : (
            <Link to="/login" className="text-sm hover:text-ink-soft">
              ログイン
            </Link>
          )}
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-line px-4 py-3 sm:hidden">
          <form onSubmit={submitSearch} className="mb-3 flex items-center gap-2 border border-line bg-cream px-3 py-1.5">
            <Search size={15} className="text-ink-soft" />
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="商品を検索"
              className="w-full bg-transparent text-sm outline-none"
            />
          </form>
          <nav className="flex flex-col gap-2 text-sm">
            {navCategories.map((c) => (
              <Link
                key={c.id}
                to={`/products?category=${c.id}`}
                onClick={() => setMenuOpen(false)}
                className="py-1 text-ink-soft"
              >
                {c.name}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
