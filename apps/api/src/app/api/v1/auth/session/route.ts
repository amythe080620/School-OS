import { requireAuth } from "../../../../../modules/auth/guards/require-auth";
import { apiSuccess } from "../../../../../shared/response";

/**
 * GET /v1/auth/session — protected. Returns the caller's own resolved
 * identity and tenant context (never another user's, per requireAuth's
 * guarantee) - the endpoint a future frontend AuthProvider polls/calls on
 * boot to know "who is logged in and what tenant are they in."
 *
 * Deliberately does NOT include Role/Permission data (Task 1.7 excludes
 * both) - only identity and tenant context.
 */
export const GET = requireAuth(async (context) => {
  return apiSuccess({
    userId: context.userId,
    userEmail: context.userEmail,
    schoolId: context.schoolId,
    branchId: context.branchId,
    isSuperAdmin: context.isSuperAdmin,
  });
});
