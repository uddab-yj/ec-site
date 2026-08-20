import { useCallback } from "react";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import {
  initAuth,
  login as loginThunk,
  logout as logoutAction,
  register as registerThunk,
  setUser as setUserAction,
} from "../features/auth/authSlice";
import type { AuthUser } from "../api/auth";

// エラーメッセージを保持したまま通常のErrorとして再送出する
function rethrowAsError(err: unknown, fallback: string): never {
  if (err instanceof Error) throw err;
  const message =
    typeof err === "object" && err !== null && "message" in err
      ? String((err as { message: unknown }).message)
      : fallback;
  throw new Error(message);
}

export function useAuth() {
  const dispatch = useAppDispatch();
  const token = useAppSelector((s) => s.auth.token);
  const user = useAppSelector((s) => s.auth.user);
  const isInitializing = useAppSelector((s) => s.auth.isInitializing);

  const login = useCallback(
    async (email: string, password: string): Promise<AuthUser> => {
      try {
        const result = await dispatch(loginThunk({ email, password })).unwrap();
        return result.user;
      } catch (err) {
        rethrowAsError(err, "ログインに失敗しました");
      }
    },
    [dispatch]
  );

  const register = useCallback(
    async (input: {
      email: string;
      password: string;
      name: string;
      phoneNumber: string;
    }): Promise<AuthUser> => {
      try {
        const result = await dispatch(registerThunk(input)).unwrap();
        return result.user;
      } catch (err) {
        rethrowAsError(err, "登録に失敗しました");
      }
    },
    [dispatch]
  );

  const logout = useCallback(() => {
    dispatch(logoutAction());
  }, [dispatch]);

  const init = useCallback(() => {
    dispatch(initAuth());
  }, [dispatch]);

  const setUser = useCallback(
    (nextUser: AuthUser) => {
      dispatch(setUserAction(nextUser));
    },
    [dispatch]
  );

  return { token, user, isInitializing, login, register, logout, init, setUser };
}
