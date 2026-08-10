import { requirePermission } from "../../../../modules/rbac/guards/require-permission";
import { createHomeworkSchema, listHomeworkQuerySchema } from "@school-os/shared-validation";
import {
  createHomework,
  listHomeworkForCaller,
  SectionNotFoundError,
  SubjectNotFoundError,
  AcademicSessionNotFoundError,
  HomeworkCrossTenantAccessError,
} from "../../../../modules/homework/services/homework-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../shared/response";

export const GET = requirePermission("homework:read", async (context, request) => {
  try {
    const params = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = listHomeworkQuerySchema.safeParse(params);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid query parameters.");
    }
    const result = await listHomeworkForCaller(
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

export const POST = requirePermission("homework:create", async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = createHomeworkSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid homework data.", fields);
    }
    const result = await createHomework(
      parsed.data,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(result, 201);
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
    if (err instanceof HomeworkCrossTenantAccessError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});
