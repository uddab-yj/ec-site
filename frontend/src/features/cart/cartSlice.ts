import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import * as cartApi from "../../api/cart";
import type { CartItemView } from "../../types";

interface CartState {
  items: CartItemView[];
  isLoading: boolean;
  totalQuantity: number;
  totalAmount: number;
}

const initialState: CartState = {
  items: [],
  isLoading: false,
  totalQuantity: 0,
  totalAmount: 0,
};

export const fetchCart = createAsyncThunk("cart/fetch", async (userId: string) => {
  return await cartApi.getCart(userId);
});

export const addToCart = createAsyncThunk(
  "cart/add",
  async (input: { userId: string; productId: string; quantity: number }) => {
    return await cartApi.addToCart(input.userId, input.productId, input.quantity);
  }
);

export const updateCartQuantity = createAsyncThunk(
  "cart/updateQuantity",
  async (input: { userId: string; cartItemId: string; quantity: number }) => {
    return await cartApi.updateCartQuantity(input.userId, input.cartItemId, input.quantity);
  }
);

export const removeFromCart = createAsyncThunk(
  "cart/remove",
  async (input: { userId: string; cartItemId: string }) => {
    return await cartApi.removeFromCart(input.userId, input.cartItemId);
  }
);

function computeTotals(items: CartItemView[]) {
  return {
    totalQuantity: items.reduce((sum, i) => sum + i.quantity, 0),
    totalAmount: items.reduce((sum, i) => sum + i.subtotal, 0),
  };
}

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    clearCart(state) {
      state.items = [];
      state.totalQuantity = 0;
      state.totalAmount = 0;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchCart.rejected, (state) => {
        // 取得失敗時にローディング表示のまま固まらないようにする
        // （itemsは書き換えず、直前の状態を保持する）
        state.isLoading = false;
      })
      .addMatcher(
        (action): action is ReturnType<
          typeof fetchCart.fulfilled | typeof addToCart.fulfilled |
          typeof updateCartQuantity.fulfilled | typeof removeFromCart.fulfilled
        > =>
          [
            fetchCart.fulfilled.type,
            addToCart.fulfilled.type,
            updateCartQuantity.fulfilled.type,
            removeFromCart.fulfilled.type,
          ].includes(action.type),
        (state, action) => {
          state.items = action.payload;
          state.isLoading = false;
          Object.assign(state, computeTotals(action.payload));
        }
      );
  },
});

export const { clearCart } = cartSlice.actions;
export default cartSlice.reducer;
