import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  restoreExam,
  ExamCrossTenantAccessError,
} from "../../../../../../modules/exam/services/exam-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

export const POST = requirePermission("exam:delete", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const examRow = await restoreExam(
      id,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(examRow);
  } catch (err) {
    if (err instanceof ExamCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Exam not found.");
    }
    return apiInternalError(err);
  }
});
