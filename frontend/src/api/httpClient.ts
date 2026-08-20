import { ApiRequestError } from "./client";

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "/api/v1";

const ACCESS_TOKEN_KEY = "ec-access-token";
const REFRESH_TOKEN_KEY = "ec-refresh-token";

export const tokenStorage = {
  getAccess(): string | null {
    try {
      return localStorage.getItem(ACCESS_TOKEN_KEY);
    } catch {
      return null;
    }
  },
  getRefresh(): string | null {
    try {
      return localStorage.getItem(REFRESH_TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(access: string, refresh: string) {
    try {
      localStorage.setItem(ACCESS_TOKEN_KEY, access);
      localStorage.setItem(REFRESH_TOKEN_KEY, refresh);
    } catch {
      // localStorageが利用できない環境では無視する
    }
  },
  setAccess(access: string) {
    try {
      localStorage.setItem(ACCESS_TOKEN_KEY, access);
    } catch {
      // ignore
    }
  },
  clear() {
    try {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
    } catch {
      // ignore
    }
  },
};

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  auth?: boolean; // trueの場合、Authorizationヘッダーを付与する（デフォルトtrue）
  query?: Record<string, string | number | boolean | undefined>;
}

// リフレッシュトークンでアクセストークンを再発行する。
// 同時に複数リクエストが401になった場合でもリフレッシュは1回だけ行うよう
// 進行中のPromiseを共有する。
let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refresh = tokenStorage.getRefresh();
    if (!refresh) throw new ApiRequestError("認証情報がありません", 401);

    const res = await fetch(`${BASE_URL}/auth/token/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    });

    if (!res.ok) {
      tokenStorage.clear();
      throw new ApiRequestError("セッションの有効期限が切れました。再度ログインしてください", 401);
    }

    const data = (await res.json()) as { access: string };
    tokenStorage.setAccess(data.access);
    return data.access;
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

function buildQuery(query?: RequestOptions["query"]): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

// DRFの標準的なエラーレスポンス（{detail: "..."} や {field: ["msg", ...]}）を
// 単一のメッセージ文字列に変換する
function extractErrorMessage(body: unknown, fallback: string): string {
  if (!body || typeof body !== "object") return fallback;
  const obj = body as Record<string, unknown>;
  if (typeof obj.detail === "string") return obj.detail;
  const firstKey = Object.keys(obj)[0];
  if (firstKey) {
    const value = obj[firstKey];
    if (Array.isArray(value) && typeof value[0] === "string") {
      return value[0];
    }
    if (typeof value === "string") return value;
  }
  return fallback;
}

// multipart/form-data でのリクエスト用（テキスト項目とファイルを同時に送る場合に使う）。
// JSON化せず、ブラウザにboundary付きのContent-Typeを自動設定させる。
export async function apiFormRequest<T>(
  path: string,
  method: "POST" | "PATCH" | "PUT",
  formData: FormData,
  _retry = false
): Promise<T> {
  const headers: Record<string, string> = {};
  const access = tokenStorage.getAccess();
  if (access) headers["Authorization"] = `Bearer ${access}`;

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: formData,
    });
  } catch {
    throw new ApiRequestError(
      "サーバーに接続できませんでした。ネットワーク状態をご確認ください",
      0
    );
  }

  if (res.status === 401 && !_retry && tokenStorage.getRefresh()) {
    try {
      await refreshAccessToken();
      return apiFormRequest<T>(path, method, formData, true);
    } catch (err) {
      throw err instanceof ApiRequestError
        ? err
        : new ApiRequestError("認証に失敗しました", 401);
    }
  }

  let payload: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!res.ok) {
    throw new ApiRequestError(
      extractErrorMessage(payload, "保存に失敗しました"),
      res.status
    );
  }

  return payload as T;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
  _retry = false
): Promise<T> {
  const { method = "GET", body, auth = true, query } = options;

  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) {
    const access = tokenStorage.getAccess();
    if (access) headers["Authorization"] = `Bearer ${access}`;
  }

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}${buildQuery(query)}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiRequestError(
      "サーバーに接続できませんでした。ネットワーク状態をご確認ください",
      0
    );
  }

  // アクセストークン期限切れの場合、リフレッシュして1回だけ再試行する
  if (res.status === 401 && auth && !_retry && tokenStorage.getRefresh()) {
    try {
      await refreshAccessToken();
      return apiRequest<T>(path, options, true);
    } catch (err) {
      throw err instanceof ApiRequestError
        ? err
        : new ApiRequestError("認証に失敗しました", 401);
    }
  }

  if (res.status === 204) {
    return undefined as T;
  }

  let payload: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!res.ok) {
    throw new ApiRequestError(
      extractErrorMessage(payload, "リクエストに失敗しました"),
      res.status
    );
  }

  return payload as T;
}

// DRFのデフォルトページネーション形式
export interface DjangoPage<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// ページ番号を指定せず全件取得する（カテゴリ等、件数が少ないことが前提のリソース向け）
export async function fetchAllPages<T>(
  path: string,
  query?: RequestOptions["query"]
): Promise<T[]> {
  const all: T[] = [];
  let page = 1;
  for (;;) {
    const res = await apiRequest<DjangoPage<T>>(path, { query: { ...query, page } });
    all.push(...res.results);
    if (!res.next) break;
    page += 1;
  }
  return all;
}
