"use client";

import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from "react";
import {
  createAuthApiClient,
  ApiClientError,
  type SessionInfo,
  type AuthApiClient,
} from "./auth-client";

/**
 * Authentication Provider (Task 1.7 "Authentication Provider" / "Authentication Hooks").
 *
 * A single React context every Portal app wraps its tree with. Holds only
 * identity/tenant state (SessionInfo) - deliberately no Role/Permission
 * state (Task 1.7 excludes both). Session state is fetched from
 * apps/api's /v1/auth/session endpoint on mount, not derived from a
 * client-side-readable cookie (the Supabase session cookie is httpOnly by
 * design, per 09_SECURITY_GUIDE.md's Session Management requirements -
 * client-side JS cannot and must not read it directly).
 */

export type AuthState =
  | { status: "loading" }
  | { status: "authenticated"; session: SessionInfo }
  | { status: "unauthenticated" };

export interface AuthContextValue {
  state: AuthState;
  client: AuthApiClient;
  login: (
    email: string,
    password: string,
    rememberMe?: boolean,
  ) => Promise<{ success: true } | { success: false; message: string }>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export interface AuthProviderProps {
  apiBaseUrl: string;
  children: ReactNode;
}

export function AuthProvider({ apiBaseUrl, children }: AuthProviderProps) {
  const [client] = useState(() => createAuthApiClient(apiBaseUrl));
  const [state, setState] = useState<AuthState>({ status: "loading" });

  const refresh = useCallback(async () => {
    try {
      const session = await client.getSession();
      setState({ status: "authenticated", session });
    } catch (err) {
      if (err instanceof ApiClientError && err.code === "AUTH_UNAUTHENTICATED") {
        setState({ status: "unauthenticated" });
      } else {
        // A non-auth failure (network, 500) is treated as unauthenticated
        // for UI purposes - a protected screen must never render as if
        // logged in when session status is genuinely unknown
        // (fail-closed, 02_SYSTEM_ARCHITECTURE.md Section 16).
        setState({ status: "unauthenticated" });
      }
    }
  }, [client]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(
    async (email: string, password: string, rememberMe = false) => {
      try {
        await client.login({ email, password, rememberMe });
        await refresh();
        return { success: true as const };
      } catch (err) {
        const message =
          err instanceof ApiClientError ? err.message : "Login failed. Please try again.";
        return { success: false as const, message };
      }
    },
    [client, refresh],
  );

  const logout = useCallback(async () => {
    try {
      await client.logout();
    } finally {
      setState({ status: "unauthenticated" });
    }
  }, [client]);

  return (
    <AuthContext.Provider value={{ state, client, login, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

/** The primary hook - every screen needing auth state uses this. */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth() must be used within an AuthProvider.");
  }
  return ctx;
}

/** Convenience hook for the common "is there a logged-in user" boolean check. */
export function useIsAuthenticated(): boolean {
  const { state } = useAuth();
  return state.status === "authenticated";
}
