import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import * as authApi from "../../api/auth";
import type { AuthUser } from "../../api/auth";
import { tokenStorage } from "../../api/httpClient";

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  isInitializing: boolean;
}

const initialState: AuthState = {
  token: tokenStorage.getAccess(),
  user: null,
  isInitializing: true,
};

export const login = createAsyncThunk(
  "auth/login",
  async (input: { email: string; password: string }) => {
    // トークンの永続化自体は src/api/auth.ts の login() 内で行われる（access + refresh）
    return await authApi.login(input.email, input.password);
  }
);

export const register = createAsyncThunk(
  "auth/register",
  async (input: { email: string; password: string; name: string; phoneNumber: string }) => {
    return await authApi.register(input);
  }
);

// アプリ起動時、保存済みのアクセストークンからログイン状態を復元する
export const initAuth = createAsyncThunk("auth/init", async (_: void, { getState }) => {
  const state = getState() as { auth: AuthState };
  if (!state.auth.token) return null;
  return await authApi.fetchCurrentUser();
});

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUser(state, action: PayloadAction<AuthUser>) {
      state.user = action.payload;
    },
    logout(state) {
      state.user = null;
      state.token = null;
      tokenStorage.clear();
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.fulfilled, (state, action) => {
        state.token = action.payload.token;
        state.user = action.payload.user;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.token = action.payload.token;
        state.user = action.payload.user;
      })
      .addCase(initAuth.fulfilled, (state, action) => {
        state.user = action.payload;
        state.isInitializing = false;
      })
      .addCase(initAuth.rejected, (state) => {
        state.user = null;
        state.token = null;
        state.isInitializing = false;
        tokenStorage.clear();
      });
  },
});

export const { setUser, logout } = authSlice.actions;
export default authSlice.reducer;
