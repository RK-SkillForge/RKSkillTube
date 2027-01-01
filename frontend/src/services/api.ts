import { API_BASE_URL } from "@/lib/constants";
import type {
  AdminStatsResponse,
  LoginPayload,
  PaginatedUsersResponse,
  PasswordChangePayload,
  ProfileUpdatePayload,
  RegisterPayload,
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

let refreshPromise: Promise<boolean> | null = null;

async function silentRefreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: "POST",
          credentials: "include",
        });
        return res.ok;
      } catch {
        return false;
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
  const headers = new Headers(options.headers);

  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  if (response.status === 401 && retryOn401 && !path.startsWith("/auth/")) {
    const refreshed = await silentRefreshSession();
    if (refreshed) {
      const retryResponse = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
        credentials: "include",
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

  login: async (payload: LoginPayload): Promise<void> => {
    await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  googleLogin: async (idToken: string): Promise<void> => {
    await apiFetch("/auth/google", {
      method: "POST",
      body: JSON.stringify({ id_token: idToken }),
    });
  },

  refresh: silentRefreshSession,

  logout: async (): Promise<void> => {
    await apiFetch("/auth/logout", {
      method: "POST",
    });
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
  getStats: () => apiFetch<AdminStatsResponse>("/admin/stats"),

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
