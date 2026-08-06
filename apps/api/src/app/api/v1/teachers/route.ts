import { requireAuth } from "../../../../modules/auth/guards/require-auth";
import { requirePermission } from "../../../../modules/rbac/guards/require-permission";
import { createTeacherSchema, listTeachersQuerySchema } from "@school-os/shared-validation";
import {
  createTeacher,
  listTeachersForCaller,
  BranchNotFoundError,
  TeacherCodeTakenError,
  EmployeeIdTakenError,
  CrossTenantTeacherAccessError,
} from "../../../../modules/teacher/services/teacher-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../shared/response";

export const GET = requireAuth(async (context, request) => {
  try {
    const params = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = listTeachersQuerySchema.safeParse(params);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid query parameters.");
    }
    const result = await listTeachersForCaller(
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

export const POST = requirePermission("teacher:create", async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = createTeacherSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid teacher data.", fields);
    }
    const newTeacher = await createTeacher(
      parsed.data,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(newTeacher, 201);
  } catch (err) {
    if (err instanceof BranchNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { branchId: err.message });
    }
    if (err instanceof TeacherCodeTakenError) {
      return apiError("VALIDATION_FAILED", err.message, { teacherCode: err.message });
    }
    if (err instanceof EmployeeIdTakenError) {
      return apiError("VALIDATION_FAILED", err.message, { employeeId: err.message });
    }
    if (err instanceof CrossTenantTeacherAccessError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});
