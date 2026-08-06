import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  archiveTeacher,
  CrossTenantTeacherAccessError,
} from "../../../../../../modules/teacher/services/teacher-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

export const POST = requirePermission("teacher:delete", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const teacher = await archiveTeacher(
      id,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(teacher);
  } catch (err) {
    if (err instanceof CrossTenantTeacherAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Teacher not found.");
    }
    return apiInternalError(err);
  }
});
