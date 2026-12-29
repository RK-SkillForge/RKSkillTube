"use client";

import { useSyncExternalStore } from "react";
import { STORAGE_KEYS } from "@/lib/constants";
import { authApi, clearStoredTokens } from "@/services/api";
import type { LoginPayload, RegisterPayload, User } from "@/types/auth";

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  initialized: boolean;
  error: string | null;
}

let state: AuthState = {
  user: null,
  isLoading: false,
  isAuthenticated: false,
  initialized: false,
  error: null,
};

const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

function setState(partial: Partial<AuthState>): void {
  state = { ...state, ...partial };
  emit();
}

export const authStore = {
  getSnapshot: () => state,
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  async initialize(): Promise<void> {
    if (state.initialized || typeof window === "undefined") return;
    const token = window.localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    if (!token) {
      setState({ initialized: true, isAuthenticated: false, user: null });
      return;
    }

    setState({ isLoading: true });
    try {
      const user = await authApi.me();
      window.localStorage.setItem(STORAGE_KEYS.USER_CACHE, JSON.stringify(user));
      setState({
        user,
        isAuthenticated: true,
        isLoading: false,
        initialized: true,
        error: null,
      });
    } catch {
      clearStoredTokens();
      setState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        initialized: true,
      });
    }
  },

  async login(payload: LoginPayload): Promise<User> {
    setState({ isLoading: true, error: null });
    try {
      await authApi.login(payload);
      const user = await authApi.me();
      window.localStorage.setItem(STORAGE_KEYS.USER_CACHE, JSON.stringify(user));
      setState({
        user,
        isAuthenticated: true,
        isLoading: false,
        initialized: true,
        error: null,
      });
      return user;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Login failed";
      setState({ isLoading: false, error: message });
      throw err;
    }
  },

  async loginWithGoogle(idToken: string): Promise<User> {
    setState({ isLoading: true, error: null });
    try {
      await authApi.googleLogin(idToken);
      const user = await authApi.me();
      window.localStorage.setItem(STORAGE_KEYS.USER_CACHE, JSON.stringify(user));
      setState({
        user,
        isAuthenticated: true,
        isLoading: false,
        initialized: true,
        error: null,
      });
      return user;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Google authentication failed";
      setState({ isLoading: false, error: message });
      throw err;
    }
  },

  async register(payload: RegisterPayload): Promise<User> {
    setState({ isLoading: true, error: null });
    try {
      await authApi.register(payload);
      return await this.login({
        email: payload.email,
        password: payload.password,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Registration failed";
      setState({ isLoading: false, error: message });
      throw err;
    }
  },

  async logout(): Promise<void> {
    setState({ isLoading: true });
    await authApi.logout();
    setState({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
    });
  },

  setUser(user: User): void {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEYS.USER_CACHE, JSON.stringify(user));
    }
    setState({ user, isAuthenticated: true });
  },
};

export function useAuthStore(): AuthState & typeof authStore {
  const snapshot = useSyncExternalStore(
    authStore.subscribe,
    authStore.getSnapshot,
    authStore.getSnapshot
  );

  return {
    ...snapshot,
    ...authStore,
  };
}
