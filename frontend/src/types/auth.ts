export type UserRole = "USER" | "CREATOR" | "ADMIN";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  avatar_url: string | null;
  bio: string | null;
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
  updated_at: string | null;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  full_name: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface ProfileUpdatePayload {
  full_name?: string;
  bio?: string | null;
  avatar_url?: string | null;
}

export interface PasswordChangePayload {
  current_password: string;
  new_password: string;
}

export interface PaginatedUsersResponse {
  items: User[];
  total: number;
  page: number;
  limit: number;
}

export interface AdminStatsResponse {
  total_users: number;
  active_users: number;
  suspended_users: number;
  verified_users: number;
  users_by_role: Record<string, number>;
  recent_users: User[];
}
