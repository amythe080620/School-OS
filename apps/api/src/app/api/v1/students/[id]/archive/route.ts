import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  archiveStudent,
  CrossTenantStudentAccessError,
} from "../../../../../../modules/student/services/student-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

export const POST = requirePermission("student:delete", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const student = await archiveStudent(
      id,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(student);
  } catch (err) {
    if (err instanceof CrossTenantStudentAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Student not found.");
    }
    return apiInternalError(err);
  }
});
