import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  restoreClass,
  CrossTenantClassAccessError,
} from "../../../../../../modules/class/services/class-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

export const POST = requirePermission("class:delete", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const schoolClass = await restoreClass(
      id,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(schoolClass);
  } catch (err) {
    if (err instanceof CrossTenantClassAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Class not found.");
    }
    return apiInternalError(err);
  }
});
