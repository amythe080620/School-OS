import { resolveAuthenticatedUser } from "../resolvers/user-context-resolver";
import { resolveTenantContext, type TenantContext } from "../resolvers/tenant-resolver";
import { apiError, type ApiErrorBody } from "../../../shared/response";
import { NextResponse } from "next/server";

/**
 * Auth Guard.
 *
 * This IS the Tenant Context Middleware's enforcement point
 * (02_SYSTEM_ARCHITECTURE.md Section 4.4), implemented as a Route Handler
 * wrapper rather than literal Next.js middleware.ts - see
 * apps/api/middleware.ts's docblock for the full rationale (Edge runtime
 * cannot run Postgres queries).
 *
 * Applies the fixed ordering from 02_SYSTEM_ARCHITECTURE.md Section 6:
 * Auth (resolveAuthenticatedUser) -> Tenant Context (resolveTenantContext)
 * -> only then does the wrapped handler (business logic) run. Role/
 * Permission checks (the remaining two steps of the full Authorization
 * Flow, 02_SYSTEM_ARCHITECTURE.md Section 8) are explicitly NOT
 * implemented here - Task 1.7 excludes Roles and Permissions; this guard
 * only proves "who is this" and "which tenant do they belong to," not
 * "are they allowed to do this specific thing." A future task adds a
 * requireRole()/requirePermission() layer composing on top of this one.
 */

export interface AuthenticatedRequestContext extends TenantContext {
  userEmail: string;
}

type ProtectedHandler = (context: AuthenticatedRequestContext) => Promise<NextResponse>;

export function requireAuth(handler: ProtectedHandler) {
  return async (): Promise<NextResponse<ApiErrorBody> | NextResponse> => {
    const user = await resolveAuthenticatedUser();

    if (!user) {
      return apiError("AUTH_UNAUTHENTICATED", "Authentication required.");
    }

    const tenantContext = await resolveTenantContext(user.id);

    if (!tenantContext) {
      // Deliberately the SAME uniform failure shape as AUTH_UNAUTHENTICATED
      // would be inappropriate here - an unresolved tenant context for a
      // genuinely authenticated user is a distinct, actionable condition
      // (e.g., account deprovisioned mid-session) worth its own code, but
      // it never reveals *why* resolution failed beyond that
      // (09_SECURITY_GUIDE.md Section 5.4's non-disclosure principle).
      return apiError(
        "AUTH_TENANT_UNRESOLVED",
        "Your account could not be resolved to an active tenant.",
      );
    }

    return handler({ ...tenantContext, userEmail: user.email ?? "" });
  };
}
