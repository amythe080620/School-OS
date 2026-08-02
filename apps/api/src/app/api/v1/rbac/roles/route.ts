import { z } from "zod";
import { requirePermission } from "../../../../../modules/rbac/guards/require-permission";
import {
  assignRole,
  revokeRole,
  CrossTenantAssignmentError,
} from "../../../../../modules/rbac/services/rbac-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

const roleAssignmentSchema = z.object({
  targetUserId: z.string().uuid(),
  roleId: z.string().uuid(),
});

/**
 * POST /v1/rbac/roles — assigns a Role to a user. Protected by
 * requirePermission("role:create") - the first real consumer of Task
 * 1.8's Authorization Middleware, proving the full 3-step flow
 * (Auth -> Tenant Context -> Permission) works end-to-end for a real
 * endpoint, not just in isolation.
 */
export const POST = requirePermission("role:create", async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = roleAssignmentSchema.safeParse(body);

    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "targetUserId and roleId (both UUIDs) are required.");
    }

    await assignRole({
      actorUserId: context.userId,
      actorSchoolId: context.schoolId,
      actorIsSuperAdmin: context.isSuperAdmin,
      targetUserId: parsed.data.targetUserId,
      roleId: parsed.data.roleId,
    });

    return apiSuccess({ assigned: true });
  } catch (err) {
    if (err instanceof CrossTenantAssignmentError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});

/**
 * DELETE /v1/rbac/roles — revokes a Role from a user. Protected by
 * requirePermission("role:delete").
 */
export const DELETE = requirePermission("role:delete", async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = roleAssignmentSchema.safeParse(body);

    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "targetUserId and roleId (both UUIDs) are required.");
    }

    await revokeRole({
      actorUserId: context.userId,
      actorSchoolId: context.schoolId,
      actorIsSuperAdmin: context.isSuperAdmin,
      targetUserId: parsed.data.targetUserId,
      roleId: parsed.data.roleId,
    });

    return apiSuccess({ revoked: true });
  } catch (err) {
    if (err instanceof CrossTenantAssignmentError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});
