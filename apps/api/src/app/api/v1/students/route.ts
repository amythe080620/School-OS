import { requireAuth } from "../../../../modules/auth/guards/require-auth";
import { requirePermission } from "../../../../modules/rbac/guards/require-permission";
import { createStudentSchema, listStudentsQuerySchema } from "@school-os/shared-validation";
import {
  createStudent,
  listStudentsForCaller,
  BranchNotFoundError,
  AcademicSessionNotFoundError,
  ClassNotFoundError,
  SectionNotFoundError,
  RollNumberTakenError,
  CrossTenantStudentAccessError,
} from "../../../../modules/student/services/student-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../shared/response";

export const GET = requireAuth(async (context, request) => {
  try {
    const params = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = listStudentsQuerySchema.safeParse(params);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid query parameters.");
    }
    const result = await listStudentsForCaller(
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

export const POST = requirePermission("student:create", async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = createStudentSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid student data.", fields);
    }
    const newStudent = await createStudent(
      parsed.data,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(newStudent, 201);
  } catch (err) {
    if (err instanceof BranchNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { branchId: err.message });
    }
    if (err instanceof AcademicSessionNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { academicSessionId: err.message });
    }
    if (err instanceof ClassNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { classId: err.message });
    }
    if (err instanceof SectionNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { sectionId: err.message });
    }
    if (err instanceof RollNumberTakenError) {
      return apiError("VALIDATION_FAILED", err.message, { rollNumber: err.message });
    }
    if (err instanceof CrossTenantStudentAccessError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});
