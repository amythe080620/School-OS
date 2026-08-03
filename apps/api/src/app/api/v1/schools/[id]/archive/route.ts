import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  archiveSchool,
  CrossTenantSchoolAccessError,
} from "../../../../../../modules/school/services/school-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

/** POST /v1/schools/[id]/archive — soft delete, Super Admin only (school:delete). */
export const POST = requirePermission("school:delete", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const school = await archiveSchool(id, context.userId, context.schoolId, context.isSuperAdmin);
    return apiSuccess(school);
  } catch (err) {
    if (err instanceof CrossTenantSchoolAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "School not found.");
    }
    return apiInternalError(err);
  }
});
