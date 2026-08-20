import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ClipboardList,
  Users,
  MessageSquareText,
  LogOut,
  ExternalLink,
} from "lucide-react";
import clsx from "clsx";
import { useAuth } from "../../hooks/useAuth";
import { LogoMark } from "./LogoMark";

const NAV_ITEMS = [
  { to: "/admin", label: "ダッシュボード", icon: LayoutDashboard, end: true },
  { to: "/admin/products", label: "商品管理", icon: Package },
  { to: "/admin/categories", label: "カテゴリ管理", icon: FolderTree },
  { to: "/admin/orders", label: "注文管理", icon: ClipboardList },
  { to: "/admin/members", label: "会員管理", icon: Users },
  { to: "/admin/reviews", label: "レビュー管理", icon: MessageSquareText },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex min-h-full">
      <aside className="hidden w-56 shrink-0 border-r border-line bg-cream sm:flex sm:flex-col">
        <div className="border-b border-line px-5 py-5">
          <p className="flex items-center gap-2 font-display text-xl text-ink">
            <LogoMark size={22} className="text-forest" />
            THANGKA ART
          </p>
          <p className="text-xs text-ink-soft">管理コンソール</p>
        </div>
        <nav className="flex-1 py-3">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                clsx(
                  "flex items-center gap-3 px-5 py-2.5 text-sm transition-colors",
                  isActive
                    ? "border-r-2 border-forest bg-paper-dim text-ink font-medium"
                    : "text-ink-soft hover:bg-paper-dim"
                )
              }
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-line p-4 text-xs">
          <p className="mb-1 text-ink-soft">ログイン中</p>
          <p className="mb-3 font-medium">{user?.name}</p>
          <Link
            to="/"
            className="mb-2 flex items-center gap-1.5 text-ink-soft hover:text-ink"
          >
            <ExternalLink size={13} /> ストアを見る
          </Link>
          <button
            onClick={() => {
              logout();
              navigate("/");
            }}
            className="flex items-center gap-1.5 text-rust"
          >
            <LogOut size={13} /> ログアウト
          </button>
        </div>
      </aside>

      <div className="flex-1 overflow-x-hidden">
        <Outlet />
      </div>
    </div>
  );
}
