import { requirePermission } from "../../../../../modules/rbac/guards/require-permission";
import { updateUserSchema } from "@school-os/shared-validation";
import {
  getUser,
  updateUser,
  UserCrossTenantAccessError,
  BranchNotFoundError,
} from "../../../../../modules/user/services/user-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

function idFromPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 1] ?? "";
}

export const GET = requirePermission("user:read", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const u = await getUser(id, context.schoolId, context.isSuperAdmin);
    return apiSuccess(u);
  } catch (err) {
    if (err instanceof UserCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "User not found.");
    }
    return apiInternalError(err);
  }
});

export const PATCH = requirePermission("user:update", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid user data.", fields);
    }
    const u = await updateUser(
      id,
      parsed.data,
      context.userId,
      context.schoolId,
      context.isSuperAdmin,
    );
    return apiSuccess(u);
  } catch (err) {
    if (err instanceof UserCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "User not found.");
    }
    if (err instanceof BranchNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { branchId: err.message });
    }
    return apiInternalError(err);
  }
});
