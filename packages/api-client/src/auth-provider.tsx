"use client";

import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from "react";
import {
  createAuthApiClient,
  ApiClientError,
  type SessionInfo,
  type AuthApiClient,
} from "./auth-client";
import { createRbacApiClient, type RbacApiClient } from "./rbac-client";

/**
 * Authentication Provider (Task 1.7 "Authentication Provider" / "Authentication Hooks").
 *
 * A single React context every Portal app wraps its tree with. Holds
 * identity/tenant state (SessionInfo) AND, as of Task 1.8, the caller's
 * effective permission set and Role names - Task 1.7 deliberately
 * excluded both since Roles/Permissions didn't exist yet architecturally;
 * this is the planned extension point, not a rewrite of Task 1.7's
 * session-management logic (login/logout/refresh below are unchanged from
 * Task 1.7 except where explicitly noted).
 *
 * Session AND permissions are fetched from apps/api on mount/refresh, not
 * derived from a client-side-readable cookie (the Supabase session cookie
 * is httpOnly by design, per 09_SECURITY_GUIDE.md's Session Management
 * requirements - client-side JS cannot and must not read it directly).
 */

export type AuthState =
  | { status: "loading" }
  | {
      status: "authenticated";
      session: SessionInfo;
      permissions: Set<string>;
      roles: string[];
    }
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
  const [rbacClient] = useState<RbacApiClient>(() => createRbacApiClient(apiBaseUrl));
  const [state, setState] = useState<AuthState>({ status: "loading" });

  const refresh = useCallback(async () => {
    try {
      const session = await client.getSession();
      // Task 1.8: fetch permissions/roles alongside session, in parallel -
      // both calls are independent reads of the same authenticated
      // request context, no ordering dependency between them.
      const myPermissions = await rbacClient.getMyPermissions();
      setState({
        status: "authenticated",
        session,
        permissions: new Set(myPermissions.permissions),
        roles: myPermissions.roles,
      });
    } catch (err) {
      if (err instanceof ApiClientError && err.code === "AUTH_UNAUTHENTICATED") {
        setState({ status: "unauthenticated" });
      } else {
        // A non-auth failure (network, 500, or the permissions fetch
        // itself failing) is treated as unauthenticated for UI purposes -
        // a protected screen must never render as if logged in (with
        // stale or absent permissions) when status is genuinely unknown
        // (fail-closed, 02_SYSTEM_ARCHITECTURE.md Section 16).
        setState({ status: "unauthenticated" });
      }
    }
  }, [client, rbacClient]);

  // Task 1.11 (Foundation Lock) fix: the mount-time check is inlined here
  // rather than calling refresh() (above) from this effect - this package
  // had no lint script until Task 1.11 added one, and doing so surfaced
  // the exact same react-hooks/set-state-in-effect issue already found
  // and fixed in admin-portal's screens (Tasks 1.9-1.10): calling a
  // useCallback-wrapped async function that eventually calls setState is
  // still flagged as a synchronous setState-in-effect. refresh() itself
  // is unchanged and still used by login() and any manual refresh call -
  // only this initial mount check is restructured.
  useEffect(() => {
    let cancelled = false;

    async function checkSession() {
      try {
        const session = await client.getSession();
        const myPermissions = await rbacClient.getMyPermissions();
        if (cancelled) return;
        setState({
          status: "authenticated",
          session,
          permissions: new Set(myPermissions.permissions),
          roles: myPermissions.roles,
        });
      } catch {
        if (!cancelled) setState({ status: "unauthenticated" });
      }
    }

    void checkSession();
    return () => {
      cancelled = true;
    };
  }, [client, rbacClient]);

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

/**
 * Task 1.8: convenience hook for permission-based UI decisions. Returns
 * false while loading/unauthenticated - a permission-gated element never
 * renders speculatively before the real answer is known
 * (fail-closed, matching AuthProvider's own refresh() failure handling).
 */
export function useHasPermission(permission: string): boolean {
  const { state } = useAuth();
  if (state.status !== "authenticated") return false;
  return state.permissions.has(permission) || state.session.isSuperAdmin;
}
