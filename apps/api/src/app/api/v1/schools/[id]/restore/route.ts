import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  restoreSchool,
  CrossTenantSchoolAccessError,
} from "../../../../../../modules/school/services/school-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

/** POST /v1/schools/[id]/restore — undo soft delete, Super Admin only (school:delete, the same permission that archived it). */
export const POST = requirePermission("school:delete", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const school = await restoreSchool(id, context.userId, context.schoolId, context.isSuperAdmin);
    return apiSuccess(school);
  } catch (err) {
    if (err instanceof CrossTenantSchoolAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "School not found.");
    }
    return apiInternalError(err);
  }
});
