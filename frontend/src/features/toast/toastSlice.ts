import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { AppThunk } from "../../app/store";

export interface Toast {
  id: number;
  message: string;
  variant: "success" | "error" | "info";
}

interface ToastState {
  toasts: Toast[];
}

const initialState: ToastState = { toasts: [] };

let counter = 0;

const toastSlice = createSlice({
  name: "toast",
  initialState,
  reducers: {
    addToast(state, action: PayloadAction<Toast>) {
      state.toasts.push(action.payload);
    },
    removeToast(state, action: PayloadAction<number>) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
});

export const { addToast, removeToast } = toastSlice.actions;

// 表示から一定時間後に自動で消えるトーストを追加するthunk
export function pushToast(
  message: string,
  variant: Toast["variant"] = "info"
): AppThunk {
  return (dispatch) => {
    const id = ++counter;
    dispatch(addToast({ id, message, variant }));
    setTimeout(() => dispatch(removeToast(id)), 3200);
  };
}

export default toastSlice.reducer;
