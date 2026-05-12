import type { Identity } from "@icp-sdk/core/agent";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useSyncExternalStore } from "react";

export interface UseAuthReturn {
  isAuthenticated: boolean;
  isInitializing: boolean;
  isLoggingIn: boolean;
  identity: Identity | null;
  principal: string | null;
  login: () => void;
  logout: () => void;
}

const AUTH_STORAGE_KEY = "creditshop:is-authenticated";
const USER_KEY_STORAGE = "creditshop:user-key";
const AUTH_EVENT = "creditshop-auth-change";

function ensureUserKey(): string {
  const existing = localStorage.getItem(USER_KEY_STORAGE);
  if (existing) return existing;

  const generated =
    globalThis.crypto?.randomUUID?.() ??
    `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  localStorage.setItem(USER_KEY_STORAGE, generated);
  return generated;
}

function emitAuthChange(): void {
  window.dispatchEvent(new Event(AUTH_EVENT));
}

function subscribe(callback: () => void): () => void {
  window.addEventListener(AUTH_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(AUTH_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getSnapshot(): boolean {
  return localStorage.getItem(AUTH_STORAGE_KEY) === "true";
}

export function useAuth(): UseAuthReturn {
  const isAuthenticated = useSyncExternalStore(subscribe, getSnapshot, () => false);
  const queryClient = useQueryClient();

  const login = useCallback(() => {
    ensureUserKey();
    localStorage.setItem(AUTH_STORAGE_KEY, "true");
    emitAuthChange();
  }, []);

  const logout = useCallback(() => {
    localStorage.setItem(AUTH_STORAGE_KEY, "false");
    queryClient.clear();
    emitAuthChange();
  }, [queryClient]);

  return {
    isAuthenticated,
    isInitializing: false,
    isLoggingIn: false,
    identity: null,
    principal: isAuthenticated ? ensureUserKey() : null,
    login,
    logout,
  };
}
