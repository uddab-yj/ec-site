import { useEffect } from "react";
import { Provider } from "react-redux";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { store } from "./app/store";
import { useAuth } from "./hooks/useAuth";
import { Toaster } from "./components/ui/Toaster";

import { MemberLayout } from "./components/layout/MemberLayout";
import { AdminLayout } from "./components/layout/AdminLayout";
import { RequireAuth, RequireAdmin, RedirectIfAuthed } from "./routes/guards";

import { HomePage } from "./pages/Home";
import { ProductListPage } from "./pages/ProductList";
import { ProductDetailPage } from "./pages/ProductDetail";
import { CartPage } from "./pages/Cart";
import { CheckoutPage } from "./pages/Checkout";
import { LoginPage } from "./pages/Login";
import { RegisterPage } from "./pages/Register";
import { OrdersPage } from "./pages/Orders";
import { OrderDetailPage } from "./pages/OrderDetail";
import { MyPageLayout, ProfilePage } from "./pages/mypage/Profile";
import { AddressesPage } from "./pages/mypage/Addresses";

import { AdminDashboardPage } from "./pages/admin/Dashboard";
import { AdminProductsPage } from "./pages/admin/Products";
import { AdminProductFormPage } from "./pages/admin/ProductForm";
import { AdminCategoriesPage } from "./pages/admin/Categories";
import { AdminOrdersPage } from "./pages/admin/Orders";
import { AdminOrderDetailPage } from "./pages/admin/AdminOrderDetail";
import { AdminMembersPage } from "./pages/admin/Members";
import { AdminReviewsPage } from "./pages/admin/Reviews";

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <p className="font-display text-3xl text-ink">404</p>
      <p className="mt-2 text-sm text-ink-soft">お探しのページは見つかりませんでした。</p>
    </div>
  );
}

function AppRoutes() {
  const { init } = useAuth();

  useEffect(() => {
    init();
  }, [init]);

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MemberLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/products" element={<ProductListPage />} />
          <Route path="/products/:id" element={<ProductDetailPage />} />

          <Route
            path="/login"
            element={
              <RedirectIfAuthed>
                <LoginPage />
              </RedirectIfAuthed>
            }
          />
          <Route
            path="/register"
            element={
              <RedirectIfAuthed>
                <RegisterPage />
              </RedirectIfAuthed>
            }
          />

          <Route element={<RequireAuth />}>
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/orders/:id" element={<OrderDetailPage />} />
            <Route path="/mypage" element={<MyPageLayout />}>
              <Route index element={<ProfilePage />} />
              <Route path="addresses" element={<AddressesPage />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route element={<RequireAdmin />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="products/new" element={<AdminProductFormPage />} />
            <Route path="products/:id/edit" element={<AdminProductFormPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="orders/:id" element={<AdminOrderDetailPage />} />
            <Route path="members" element={<AdminMembersPage />} />
            <Route path="reviews" element={<AdminReviewsPage />} />
          </Route>
        </Route>
      </Routes>
      <Toaster />
    </BrowserRouter>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <AppRoutes />
    </Provider>
  );
}
