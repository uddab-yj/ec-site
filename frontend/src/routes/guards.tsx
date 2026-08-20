import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Spinner } from "../components/ui/Misc";

export function RequireAuth() {
  const { user, isInitializing } = useAuth();
  const location = useLocation();

  if (isInitializing) return <Spinner label="読み込み中" />;
  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  return <Outlet />;
}

export function RequireAdmin() {
  const { user, isInitializing } = useAuth();

  if (isInitializing) return <Spinner label="読み込み中" />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "admin") return <Navigate to="/" replace />;
  return <Outlet />;
}

export function RedirectIfAuthed({ children }: { children: React.ReactNode }) {
  const { user, isInitializing } = useAuth();
  if (isInitializing) return <Spinner label="読み込み中" />;
  if (user) return <Navigate to={user.role === "admin" ? "/admin" : "/"} replace />;
  return <>{children}</>;
}
