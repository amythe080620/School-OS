import { requirePermission } from "../../../../../../../modules/rbac/guards/require-permission";
import {
  getStudentHomeworkSubmissions,
  HomeworkCrossTenantAccessError,
} from "../../../../../../../modules/homework/services/homework-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../../shared/response";

export const GET = requirePermission("homework:read", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const studentId = parts[parts.length - 2] ?? "";
    const submissions = await getStudentHomeworkSubmissions(
      studentId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(submissions);
  } catch (err) {
    if (err instanceof HomeworkCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Student not found.");
    }
    return apiInternalError(err);
  }
});
