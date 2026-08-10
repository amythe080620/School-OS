import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import { recordExamResultsSchema } from "@school-os/shared-validation";
import {
  getExamResults,
  recordExamResults,
  ExamCrossTenantAccessError,
  StudentNotInSectionError,
} from "../../../../../../modules/exam/services/exam-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

function idFromResultsPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 2] ?? "";
}

export const GET = requirePermission("exam:read", async (context, request) => {
  try {
    const id = idFromResultsPath(request.nextUrl.pathname);
    const results = await getExamResults(
      id,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(results);
  } catch (err) {
    if (err instanceof ExamCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Exam not found.");
    }
    return apiInternalError(err);
  }
});

export const POST = requirePermission("exam:update", async (context, request) => {
  try {
    const id = idFromResultsPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = recordExamResultsSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid exam result data.");
    }
    const results = await recordExamResults(
      id,
      parsed.data,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(results, 201);
  } catch (err) {
    if (err instanceof ExamCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Exam not found.");
    }
    if (err instanceof StudentNotInSectionError) {
      return apiError("VALIDATION_FAILED", err.message);
    }
    return apiInternalError(err);
  }
});
