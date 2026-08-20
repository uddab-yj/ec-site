import { useCallback } from "react";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import { pushToast, type Toast } from "../features/toast/toastSlice";

export function useToast() {
  const dispatch = useAppDispatch();
  const toasts = useAppSelector((s) => s.toast.toasts);

  const push = useCallback(
    (message: string, variant: Toast["variant"] = "info") => {
      dispatch(pushToast(message, variant));
    },
    [dispatch]
  );

  return { toasts, push };
}
