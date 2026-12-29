export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

export const STORAGE_KEYS = {
  ACCESS_TOKEN: "rk_access_token",
  REFRESH_TOKEN: "rk_refresh_token",
  USER_CACHE: "rk_user_cache",
} as const;

export const ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  REGISTER: "/register",
  PROFILE: "/profile",
  STUDIO: "/studio/dashboard",
  ADMIN_DASHBOARD: "/admin/dashboard",
  ADMIN_USERS: "/admin/users",
} as const;
