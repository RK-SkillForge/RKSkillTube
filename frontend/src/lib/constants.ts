export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

export const ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  REGISTER: "/register",
  PROFILE: "/profile",
  STUDIO: "/studio/dashboard",
  STUDIO_CHANNEL: "/studio/channel",
  ADMIN_DASHBOARD: "/admin/dashboard",
  ADMIN_USERS: "/admin/users",
  ADMIN_MODERATION: "/admin/moderation",
  ADMIN_PAYMENTS: "/admin/payments",
} as const;
