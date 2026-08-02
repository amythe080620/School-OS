import { resolveAuthenticatedUser } from "../resolvers/user-context-resolver";
import { resolveTenantContext, type TenantContext } from "../resolvers/tenant-resolver";
import { apiError, type ApiErrorBody } from "../../../shared/response";
import { NextRequest, NextResponse } from "next/server";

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
 * Flow, 02_SYSTEM_ARCHITECTURE.md Section 8) were added in Task 1.8 via
 * requirePermission (modules/rbac/guards/require-permission.ts), which
 * composes on top of this guard rather than duplicating it.
 *
 * The handler receives the original NextRequest as its second parameter
 * (needed for POST/PATCH handlers to read a request body) alongside the
 * resolved AuthenticatedRequestContext - GET handlers with no need for it
 * simply omit the second parameter, per standard TypeScript optional-
 * trailing-parameter ergonomics.
 */

export interface AuthenticatedRequestContext extends TenantContext {
  userEmail: string;
}

type ProtectedHandler = (
  context: AuthenticatedRequestContext,
  request: NextRequest,
) => Promise<NextResponse>;

export function requireAuth(handler: ProtectedHandler) {
  return async (request: NextRequest): Promise<NextResponse<ApiErrorBody> | NextResponse> => {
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

    return handler({ ...tenantContext, userEmail: user.email ?? "" }, request);
  };
}
