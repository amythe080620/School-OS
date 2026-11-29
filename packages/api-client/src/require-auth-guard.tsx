"use client";

import { useEffect, type ReactNode } from "react";
import { useAuth } from "./auth-provider";

/**
 * Protected Route guard (Task 1.7 "Protected Routes" / "Authentication
 * Guards", frontend half). Server-side protection already exists via
 * apps/api's requireAuth guard (every data-fetching call to a protected
 * endpoint fails cleanly if unauthenticated) - this component's job is
 * purely UX: redirect an unauthenticated visitor to Login before they see
 * a flash of protected-but-empty content, and show a loading state while
 * session status is still being resolved.
 *
 * This is NOT a security boundary by itself (a client-side redirect can
 * be bypassed by disabling JS) - the real boundary is requireAuth on the
 * server, per 02_SYSTEM_ARCHITECTURE.md Section 16's fail-closed
 * principle applied at the correct layer.
 */
export function RequireAuth({
  children,
  redirectTo = "/login",
  fallback,
}: {
  children: ReactNode;
  redirectTo?: string;
  /**
   * Optional app-branded loading UI shown while the session resolves (and
   * while redirecting an unauthenticated visitor). Portals pass their own
   * design-system splash; omitted, the plain default below is used.
   */
  fallback?: ReactNode;
}) {
  const { state } = useAuth();

  useEffect(() => {
    if (state.status === "unauthenticated") {
      window.location.href = redirectTo;
    }
  }, [state.status, redirectTo]);

  if (state.status === "loading") {
    if (fallback) return <>{fallback}</>;
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-screen items-center justify-center"
      >
        <p className="text-muted-foreground text-sm">Loading…</p>
      </div>
    );
  }

  if (state.status === "unauthenticated") {
    // Redirect effect above is already firing.
    return fallback ? <>{fallback}</> : null;
  }

  return <>{children}</>;
}
