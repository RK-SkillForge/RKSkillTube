import { API_BASE_URL, STORAGE_KEYS } from "@/lib/constants";
import type {
  LoginPayload,
  PaginatedUsersResponse,
  PasswordChangePayload,
  ProfileUpdatePayload,
  RegisterPayload,
  TokenPair,
  User,
  UserRole,
} from "@/types/auth";

export interface HealthResponse {
  status: string;
  database: string;
  message: string;
  version: string;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

let refreshPromise: Promise<string | null> | null = null;

function getStoredToken(key: string): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(key);
}

function setStoredTokens(tokens: TokenPair): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, tokens.access_token);
  window.localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, tokens.refresh_token);
}

export function clearStoredTokens(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
  window.localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
  window.localStorage.removeItem(STORAGE_KEYS.USER_CACHE);
}

async function silentRefreshAccessToken(): Promise<string | null> {
  const refreshToken = getStoredToken(STORAGE_KEYS.REFRESH_TOKEN);
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token: refreshToken }),
        });
        if (!res.ok) {
          clearStoredTokens();
          return null;
        }
        const tokens = (await res.json()) as TokenPair;
        setStoredTokens(tokens);
        return tokens.access_token;
      } catch {
        clearStoredTokens();
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retryOn401 = true
): Promise<T> {
  const accessToken = getStoredToken(STORAGE_KEYS.ACCESS_TOKEN);
  const headers = new Headers(options.headers);

  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (accessToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && retryOn401 && !path.startsWith("/auth/")) {
    const newAccessToken = await silentRefreshAccessToken();
    if (newAccessToken) {
      headers.set("Authorization", `Bearer ${newAccessToken}`);
      const retryResponse = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
      });
      if (!retryResponse.ok) {
        const errBody = await retryResponse.json().catch(() => ({}));
        throw new ApiError(
          errBody.detail ?? `Request failed (${retryResponse.status})`,
          retryResponse.status
        );
      }
      return retryResponse.json() as Promise<T>;
    }
  }

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new ApiError(
      errBody.detail ?? `Request failed (${response.status})`,
      response.status
    );
  }

  return response.json() as Promise<T>;
}

export const authApi = {
  register: (payload: RegisterPayload) =>
    apiFetch<User>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  login: async (payload: LoginPayload): Promise<TokenPair> => {
    const tokens = await apiFetch<TokenPair>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    setStoredTokens(tokens);
    return tokens;
  },

  googleLogin: async (idToken: string): Promise<TokenPair> => {
    const tokens = await apiFetch<TokenPair>("/auth/google", {
      method: "POST",
      body: JSON.stringify({ id_token: idToken }),
    });
    setStoredTokens(tokens);
    return tokens;
  },

  refresh: silentRefreshAccessToken,

  logout: async (): Promise<void> => {
    const refreshToken = getStoredToken(STORAGE_KEYS.REFRESH_TOKEN);
    try {
      if (refreshToken) {
        await apiFetch("/auth/logout", {
          method: "POST",
          body: JSON.stringify({ refresh_token: refreshToken }),
        });
      }
    } finally {
      clearStoredTokens();
    }
  },

  me: () => apiFetch<User>("/users/me"),

  updateProfile: (payload: ProfileUpdatePayload) =>
    apiFetch<User>("/users/me", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  changePassword: (payload: PasswordChangePayload) =>
    apiFetch<{ status: string; message: string }>("/users/me/password", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
};

export const adminApi = {
  listUsers: (params: {
    page?: number;
    limit?: number;
    role?: UserRole | "";
    search?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    if (params.role) qs.set("role", params.role);
    if (params.search) qs.set("search", params.search);
    return apiFetch<PaginatedUsersResponse>(`/admin/users?${qs.toString()}`);
  },

  updateUserRole: (userId: string, role: UserRole) =>
    apiFetch<User>(`/admin/users/${userId}/role`, {
      method: "PUT",
      body: JSON.stringify({ role }),
    }),

  updateUserStatus: (userId: string, is_active: boolean) =>
    apiFetch<User>(`/admin/users/${userId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ is_active }),
    }),
};

export async function getHealthStatus(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>("/health", { cache: "no-store" }, false);
}
