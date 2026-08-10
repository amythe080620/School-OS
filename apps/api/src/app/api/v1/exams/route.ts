import { requirePermission } from "../../../../modules/rbac/guards/require-permission";
import { createExamSchema, listExamsQuerySchema } from "@school-os/shared-validation";
import {
  createExam,
  listExamsForCaller,
  SectionNotFoundError,
  SubjectNotFoundError,
  AcademicSessionNotFoundError,
  ExamCrossTenantAccessError,
} from "../../../../modules/exam/services/exam-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../shared/response";

export const GET = requirePermission("exam:read", async (context, request) => {
  try {
    const params = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = listExamsQuerySchema.safeParse(params);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid query parameters.");
    }
    const result = await listExamsForCaller(
      parsed.data,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess({
      items: result.rows,
      page: parsed.data.page,
      pageSize: parsed.data.pageSize,
      total: result.total,
      totalPages: Math.max(1, Math.ceil(result.total / parsed.data.pageSize)),
    });
  } catch (err) {
    return apiInternalError(err);
  }
});

export const POST = requirePermission("exam:create", async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = createExamSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid exam data.", fields);
    }
    const newExam = await createExam(
      parsed.data,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(newExam, 201);
  } catch (err) {
    if (err instanceof SectionNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { sectionId: err.message });
    }
    if (err instanceof SubjectNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { subjectId: err.message });
    }
    if (err instanceof AcademicSessionNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { academicSessionId: err.message });
    }
    if (err instanceof ExamCrossTenantAccessError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});
