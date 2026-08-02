import { NextRequest, NextResponse } from "next/server";
import { requireAuth, type AuthenticatedRequestContext } from "../../auth/guards/require-auth";
import { userHasPermission } from "../services/access-validator";
import { apiError, type ApiErrorBody } from "../../../shared/response";

/**
 * Authorization Middleware (Task 1.8) — completes the full 3-step
 * Authorization Flow from 02_SYSTEM_ARCHITECTURE.md Section 8
 * (Role check -> Permission check -> Tenant-match check), which Task 1.7
 * deliberately stopped short of (that task explicitly excluded
 * Roles/Permissions - only Authentication + Tenant Context existed).
 *
 * requirePermission wraps requireAuth (Task 1.7): every protected route
 * still gets Auth + Tenant Context resolution first, then this guard adds
 * the Permission check as the next step. Route-level Tenant-match
 * checking (verifying a specific target resource's school_id) remains the
 * calling Route Handler's own responsibility once it has a concrete
 * resource to check against - see access-validator.ts's docblock.
 *
 * Super Admins bypass the permission check entirely for platform-scoped
 * permission keys (those seeded without a school_id qualifier) - this
 * mirrors 03_DATABASE_ARCHITECTURE.md Section 5.4's "Super Admin's
 * cross-tenant visibility is an explicit, separate, audited capability,"
 * expressed here as: a Super Admin's identity itself is the authorization,
 * not a specific permission grant, consistent with how the RLS policies
 * (packages/database/src/migrate.ts) already treat
 * current_user_is_super_admin() as an OR-clause bypass on every table.
 */

type PermissionProtectedHandler = (
  context: AuthenticatedRequestContext,
  request: NextRequest,
) => Promise<NextResponse>;

export function requirePermission(permission: string, handler: PermissionProtectedHandler) {
  return requireAuth(
    async (context, request): Promise<NextResponse<ApiErrorBody> | NextResponse> => {
      if (context.isSuperAdmin) {
        return handler(context, request);
      }

      const allowed = await userHasPermission(context.userId, permission);

      if (!allowed) {
        // Uniform denial shape regardless of *why* (missing Role entirely
        // vs. Role present but lacking this specific Permission) -
        // 09_SECURITY_GUIDE.md Section 5.4's non-disclosure principle,
        // applied here identically to how requireAuth already applies it
        // to AUTH_TENANT_UNRESOLVED.
        return apiError(
          "AUTHZ_PERMISSION_DENIED",
          "You do not have permission to perform this action.",
        );
      }

      return handler(context, request);
    },
  );
}
