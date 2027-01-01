"use client";

import { useEffect } from "react";
<<<<<<< HEAD
import { authStore, useAuthStore } from "@/store/useAuthStore";
=======
import { useAuthStore } from "@/store/useAuthStore";
>>>>>>> upstream/main
import type { UserRole } from "@/types/auth";

export function useAuth() {
  const store = useAuthStore();

  useEffect(() => {
    if (!store.initialized) {
<<<<<<< HEAD
      void authStore.initialize();
    }
  }, [store.initialized]);
=======
      void store.initialize();
    }
  }, [store.initialized, store]);
>>>>>>> upstream/main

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
