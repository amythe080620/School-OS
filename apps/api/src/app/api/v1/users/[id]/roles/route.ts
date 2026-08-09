import { z } from "zod";
import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import { assignRoleSchema } from "@school-os/shared-validation";
import {
  getUserRoles,
  assignRoleToUser,
  revokeRoleFromUser,
  UserCrossTenantAccessError,
  RoleNotFoundError,
  SelfRoleModificationError,
  PrivilegeEscalationError,
} from "../../../../../../modules/user/services/user-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

function idFromRolesPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 2] ?? "";
}

export const GET = requirePermission("user:read", async (context, request) => {
  try {
    const id = idFromRolesPath(request.nextUrl.pathname);
    const roles = await getUserRoles(id, context.schoolId, context.isSuperAdmin);
    return apiSuccess(roles);
  } catch (err) {
    if (err instanceof UserCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "User not found.");
    }
    return apiInternalError(err);
  }
});

export const POST = requirePermission("user:update", async (context, request) => {
  try {
    const id = idFromRolesPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = assignRoleSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "A role must be selected.");
    }
    await assignRoleToUser(
      id,
      parsed.data.roleName,
      context.userId,
      context.schoolId,
      context.isSuperAdmin,
    );
    return apiSuccess({ assigned: true }, 201);
  } catch (err) {
    if (err instanceof UserCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "User not found.");
    }
    if (err instanceof RoleNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message);
    }
    if (err instanceof SelfRoleModificationError || err instanceof PrivilegeEscalationError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});

const revokeSchema = z.object({ roleName: z.string().min(1) });

export const DELETE = requirePermission("user:update", async (context, request) => {
  try {
    const id = idFromRolesPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = revokeSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "A role must be selected.");
    }
    await revokeRoleFromUser(
      id,
      parsed.data.roleName,
      context.userId,
      context.schoolId,
      context.isSuperAdmin,
    );
    return apiSuccess({ revoked: true });
  } catch (err) {
    if (err instanceof UserCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "User not found.");
    }
    if (err instanceof RoleNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message);
    }
    if (err instanceof SelfRoleModificationError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});
