import { requirePermission } from "../../../../../../../modules/rbac/guards/require-permission";
import {
  getStudentExamResults,
  ExamCrossTenantAccessError,
} from "../../../../../../../modules/exam/services/exam-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../../shared/response";

export const GET = requirePermission("exam:read", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const studentId = parts[parts.length - 2] ?? "";
    const results = await getStudentExamResults(
      studentId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(results);
  } catch (err) {
    if (err instanceof ExamCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Student not found.");
    }
    return apiInternalError(err);
  }
});
