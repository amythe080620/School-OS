import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  deactivateUser,
  UserCrossTenantAccessError,
  SelfRoleModificationError,
} from "../../../../../../modules/user/services/user-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

export const POST = requirePermission("user:update", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const u = await deactivateUser(id, context.userId, context.schoolId, context.isSuperAdmin);
    return apiSuccess(u);
  } catch (err) {
    if (err instanceof UserCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "User not found.");
    }
    if (err instanceof SelfRoleModificationError) {
      return apiError("VALIDATION_FAILED", "You cannot deactivate your own account.");
    }
    return apiInternalError(err);
  }
});
