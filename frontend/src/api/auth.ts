import { apiRequest, tokenStorage } from "./httpClient";
import type { User } from "../types";
import { ApiRequestError } from "./client";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  phoneNumber: string;
  role: User["role"];
}

// GET/PATCH /api/v1/users/me のレスポンスは未文書化のため、
// 想定しうる複数のフィールド名を defensive に受け取る。
// 実際のレスポンスと差異があれば、ここを実物に合わせて修正すること。
interface RawUserMe {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  name?: string;
  phone_number?: string;
  is_staff?: boolean;
  is_superuser?: boolean;
  role?: string;
}

function toAuthUser(raw: RawUserMe): AuthUser {
  const joinedName = [raw.first_name, raw.last_name].filter(Boolean).join(" ");
  const name = raw.name ?? (joinedName || raw.email);
  const isAdmin = raw.role === "admin" || raw.is_staff === true || raw.is_superuser === true;
  return {
    id: raw.id,
    email: raw.email,
    name,
    phoneNumber: raw.phone_number ?? "",
    role: isAdmin ? "admin" : "member",
  };
}

interface TokenObtainPairResponse {
  access: string;
  refresh: string;
}

export async function login(email: string, password: string) {
  let tokens: TokenObtainPairResponse;
  try {
    tokens = await apiRequest<TokenObtainPairResponse>("/auth/login", {
      method: "POST",
      body: { email, password },
      auth: false,
    });
  } catch (err) {
    if (err instanceof ApiRequestError && err.status === 401) {
      throw new ApiRequestError("メールアドレスまたはパスワードが正しくありません", 401);
    }
    throw err;
  }
  tokenStorage.set(tokens.access, tokens.refresh);
  const user = await fetchCurrentUser(tokens.access);
  return { token: tokens.access, user };
}

export async function register(input: {
  email: string;
  password: string;
  name: string;
  phoneNumber: string;
}) {
  // バックエンドのRegisterスキーマは first_name のみを受け付け、姓は存在しない。
  // また register はトークンを返さないため、登録後に続けてログインを行う。
  await apiRequest<unknown>("/auth/register", {
    method: "POST",
    body: {
      email: input.email,
      password: input.password,
      first_name: input.name,
      phone_number: input.phoneNumber,
    },
    auth: false,
  });
  return login(input.email, input.password);
}

export async function fetchCurrentUser(_token?: string): Promise<AuthUser> {
  const raw = await apiRequest<RawUserMe>("/users/me");
  return toAuthUser(raw);
}

export async function updateProfile(
  _userId: string,
  input: { name?: string; phoneNumber?: string; password?: string }
): Promise<AuthUser> {
  const [first_name, ...rest] = (input.name ?? "").split(" ");
  const raw = await apiRequest<RawUserMe>("/users/me", {
    method: "PATCH",
    body: {
      ...(input.name !== undefined ? { first_name, last_name: rest.join(" ") || undefined } : {}),
      ...(input.phoneNumber !== undefined ? { phone_number: input.phoneNumber } : {}),
      ...(input.password ? { password: input.password } : {}),
    },
  });
  return toAuthUser(raw);
}

// バックエンドAPIにパスワードリセット用のエンドポイントが存在しないため未実装。
// 追加された際にここへ実装すること。現状フロントのUIからは呼び出していない。
export async function requestPasswordReset(_email: string): Promise<{ message: string }> {
  throw new ApiRequestError("この機能は現在ご利用いただけません", 501);
}

export function logoutLocal() {
  tokenStorage.clear();
}
