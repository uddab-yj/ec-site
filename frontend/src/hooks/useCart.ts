import { useCallback } from "react";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import {
  addToCart,
  clearCart,
  fetchCart,
  removeFromCart,
  updateCartQuantity,
} from "../features/cart/cartSlice";

function rethrowAsError(err: unknown, fallback: string): never {
  if (err instanceof Error) throw err;
  const message =
    typeof err === "object" && err !== null && "message" in err
      ? String((err as { message: unknown }).message)
      : fallback;
  throw new Error(message);
}

export function useCart() {
  const dispatch = useAppDispatch();
  const items = useAppSelector((s) => s.cart.items);
  const isLoading = useAppSelector((s) => s.cart.isLoading);
  const totalQuantity = useAppSelector((s) => s.cart.totalQuantity);
  const totalAmount = useAppSelector((s) => s.cart.totalAmount);

  const fetch = useCallback(
    async (userId: string) => {
      await dispatch(fetchCart(userId));
    },
    [dispatch]
  );

  const add = useCallback(
    async (userId: string, productId: string, quantity: number) => {
      try {
        await dispatch(addToCart({ userId, productId, quantity })).unwrap();
      } catch (err) {
        rethrowAsError(err, "カートへの追加に失敗しました");
      }
    },
    [dispatch]
  );

  const updateQuantity = useCallback(
    async (userId: string, cartItemId: string, quantity: number) => {
      try {
        await dispatch(updateCartQuantity({ userId, cartItemId, quantity })).unwrap();
      } catch (err) {
        rethrowAsError(err, "数量の変更に失敗しました");
      }
    },
    [dispatch]
  );

  const remove = useCallback(
    async (userId: string, cartItemId: string) => {
      try {
        await dispatch(removeFromCart({ userId, cartItemId })).unwrap();
      } catch (err) {
        rethrowAsError(err, "削除に失敗しました");
      }
    },
    [dispatch]
  );

  const clear = useCallback(() => {
    dispatch(clearCart());
  }, [dispatch]);

  return { items, isLoading, totalQuantity, totalAmount, fetch, add, updateQuantity, remove, clear };
}
