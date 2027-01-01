export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

<<<<<<< HEAD
=======
export const STORAGE_KEYS = {
  ACCESS_TOKEN: "rk_access_token",
  REFRESH_TOKEN: "rk_refresh_token",
  USER_CACHE: "rk_user_cache",
} as const;

>>>>>>> upstream/main
export const ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  REGISTER: "/register",
  PROFILE: "/profile",
  STUDIO: "/studio/dashboard",
<<<<<<< HEAD
  STUDIO_CHANNEL: "/studio/channel",
  ADMIN_DASHBOARD: "/admin/dashboard",
  ADMIN_USERS: "/admin/users",
  ADMIN_MODERATION: "/admin/moderation",
  ADMIN_PAYMENTS: "/admin/payments",
=======
  ADMIN_DASHBOARD: "/admin/dashboard",
  ADMIN_USERS: "/admin/users",
>>>>>>> upstream/main
} as const;
