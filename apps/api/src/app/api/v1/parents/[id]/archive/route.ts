import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  archiveParent,
  ParentCrossTenantAccessError,
} from "../../../../../../modules/parent/services/parent-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

export const POST = requirePermission("parent:delete", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const p = await archiveParent(id, context.userId, context.schoolId, context.isSuperAdmin);
    return apiSuccess(p);
  } catch (err) {
    if (err instanceof ParentCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Parent not found.");
    }
    return apiInternalError(err);
  }
});
