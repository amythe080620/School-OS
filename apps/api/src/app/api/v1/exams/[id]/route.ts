import { requirePermission } from "../../../../../modules/rbac/guards/require-permission";
import { updateExamSchema } from "@school-os/shared-validation";
import {
  getExam,
  updateExam,
  ExamCrossTenantAccessError,
} from "../../../../../modules/exam/services/exam-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

function idFromPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 1] ?? "";
}

export const GET = requirePermission("exam:read", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const examRow = await getExam(id, context.schoolId, context.branchId, context.isSuperAdmin);
    return apiSuccess(examRow);
  } catch (err) {
    if (err instanceof ExamCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Exam not found.");
    }
    return apiInternalError(err);
  }
});

export const PATCH = requirePermission("exam:update", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = updateExamSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid exam data.");
    }
    const updated = await updateExam(
      id,
      parsed.data,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(updated);
  } catch (err) {
    if (err instanceof ExamCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Exam not found.");
    }
    return apiInternalError(err);
  }
});
