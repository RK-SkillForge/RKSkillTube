"use client";

import { useEffect } from "react";
import { authStore, useAuthStore } from "@/store/useAuthStore";
import type { UserRole } from "@/types/auth";

export function useAuth() {
  const store = useAuthStore();

  useEffect(() => {
    if (!store.initialized) {
      void authStore.initialize();
    }
  }, [store.initialized]);

  const hasRole = (...roles: UserRole[]): boolean => {
    if (!store.user) return false;
    return roles.includes(store.user.role);
  };

  return {
    user: store.user,
    isAuthenticated: store.isAuthenticated,
    isLoading: store.isLoading,
    initialized: store.initialized,
    error: store.error,
    login: store.login.bind(store),
    loginWithGoogle: store.loginWithGoogle.bind(store),
    register: store.register.bind(store),
    logout: store.logout.bind(store),
    setUser: store.setUser.bind(store),
    hasRole,
    isAdmin: store.user?.role === "ADMIN",
    isCreator: store.user?.role === "CREATOR" || store.user?.role === "ADMIN",
  };
}
