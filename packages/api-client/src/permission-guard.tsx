"use client";

import { useEffect, type ReactNode } from "react";
import { useHasPermission } from "./auth-provider";
import { RequireAuth } from "./require-auth-guard";

/**
 * UI Permission Guard (Task 1.8) — conditionally renders children based
 * on the caller's effective permissions. Used for Feature Visibility
 * Control (e.g., hiding a "Delete" button from a user without
 * "school:delete"), not for protecting an entire page - see
 * RequirePermissionPage below for that.
 */
export function PermissionGuard({
  permission,
  fallback = null,
  children,
}: {
  permission: string;
  fallback?: ReactNode;
  children: ReactNode;
}) {
  const allowed = useHasPermission(permission);
  return allowed ? <>{children}</> : <>{fallback}</>;
}

/**
 * Protected Route guard, RBAC variant (Task 1.8's "Route Authorization" /
 * frontend half). COMPOSES WITH RequireAuth (Task 1.7,
 * require-auth-guard.tsx) rather than reimplementing its
 * authenticated/loading/redirect-to-login logic - RequireAuth already
 * correctly handles "not logged in at all"; this component only adds the
 * permission-specific check on top, for the "logged in but lacks this
 * permission" case.
 *
 * SECURITY NOTE, same as RequireAuth: this is a UX convenience (redirect
 * before a flash of content, per 05_UI_UX_DESIGN_SYSTEM.md Section 31),
 * NOT the security boundary. The real enforcement is apps/api's
 * requirePermission guard - Task 1.8's explicit "Hidden menu items cannot
 * be opened directly" requirement is satisfied by THAT server-side check,
 * since even a user who bypasses this client-side guard (e.g., disabling
 * JS, or navigating directly to a protected route) still cannot fetch any
 * protected data - every data-fetching call to apps/api independently
 * fails with AUTHZ_PERMISSION_DENIED regardless of what the client
 * renders.
 */
export function RequirePermissionPage({
  permission,
  redirectTo = "/access-denied",
  children,
}: {
  permission: string;
  redirectTo?: string;
  children: ReactNode;
}) {
  return (
    <RequireAuth>
      <PermissionCheckedContent permission={permission} redirectTo={redirectTo}>
        {children}
      </PermissionCheckedContent>
    </RequireAuth>
  );
}

/**
 * Runs only once RequireAuth has already confirmed authentication - so
 * useHasPermission's "unauthenticated -> false" branch is never the
 * reason this redirects; only a genuine missing-permission is.
 */
function PermissionCheckedContent({
  permission,
  redirectTo,
  children,
}: {
  permission: string;
  redirectTo: string;
  children: ReactNode;
}) {
  const allowed = useHasPermission(permission);

  useEffect(() => {
    if (!allowed) {
      window.location.href = redirectTo;
    }
  }, [allowed, redirectTo]);

  if (!allowed) {
    return null; // redirect effect above is already firing
  }

  return <>{children}</>;
}
