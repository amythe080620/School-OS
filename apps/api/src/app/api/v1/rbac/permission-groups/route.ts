import { z } from "zod";
import { requirePermission } from "../../../../../modules/rbac/guards/require-permission";
import {
  assignPermissionGroup,
  revokePermissionGroup,
  CrossTenantAssignmentError,
} from "../../../../../modules/rbac/services/rbac-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

const permissionGroupAssignmentSchema = z.object({
  targetUserId: z.string().uuid(),
  permissionGroupId: z.string().uuid(),
});

/**
 * POST /v1/rbac/permission-groups — assigns a Permission Group to a user
 * (Task 1.8's "Permission Assignment" / "Custom Roles" mechanism - see
 * packages/database/src/schema/rbac.ts's docblock). Protected by
 * requirePermission("role:create") - the same permission that governs
 * Role assignment, since assigning a Permission Group is the same class
 * of privileged action.
 */
export const POST = requirePermission("role:create", async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = permissionGroupAssignmentSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        "VALIDATION_FAILED",
        "targetUserId and permissionGroupId (both UUIDs) are required.",
      );
    }

    await assignPermissionGroup({
      actorUserId: context.userId,
      actorSchoolId: context.schoolId,
      actorIsSuperAdmin: context.isSuperAdmin,
      targetUserId: parsed.data.targetUserId,
      permissionGroupId: parsed.data.permissionGroupId,
    });

    return apiSuccess({ assigned: true });
  } catch (err) {
    if (err instanceof CrossTenantAssignmentError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});

/** DELETE /v1/rbac/permission-groups — revokes a Permission Group from a user. */
export const DELETE = requirePermission("role:delete", async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = permissionGroupAssignmentSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        "VALIDATION_FAILED",
        "targetUserId and permissionGroupId (both UUIDs) are required.",
      );
    }

    await revokePermissionGroup({
      actorUserId: context.userId,
      actorSchoolId: context.schoolId,
      actorIsSuperAdmin: context.isSuperAdmin,
      targetUserId: parsed.data.targetUserId,
      permissionGroupId: parsed.data.permissionGroupId,
    });

    return apiSuccess({ revoked: true });
  } catch (err) {
    if (err instanceof CrossTenantAssignmentError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});
