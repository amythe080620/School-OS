import { requirePermission } from "../../../../../modules/rbac/guards/require-permission";
import { updateTeacherSchema } from "@school-os/shared-validation";
import {
  getTeacher,
  updateTeacher,
  CrossTenantTeacherAccessError,
  TeacherCodeTakenError,
  EmployeeIdTakenError,
} from "../../../../../modules/teacher/services/teacher-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

function idFromPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 1] ?? "";
}

export const GET = requirePermission("teacher:read", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const teacher = await getTeacher(id, context.schoolId, context.branchId, context.isSuperAdmin);
    return apiSuccess(teacher);
  } catch (err) {
    if (err instanceof CrossTenantTeacherAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Teacher not found.");
    }
    return apiInternalError(err);
  }
});

export const PATCH = requirePermission("teacher:update", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = updateTeacherSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid teacher data.", fields);
    }
    const teacher = await updateTeacher(
      id,
      parsed.data,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(teacher);
  } catch (err) {
    if (err instanceof CrossTenantTeacherAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Teacher not found.");
    }
    if (err instanceof TeacherCodeTakenError) {
      return apiError("VALIDATION_FAILED", err.message, { teacherCode: err.message });
    }
    if (err instanceof EmployeeIdTakenError) {
      return apiError("VALIDATION_FAILED", err.message, { employeeId: err.message });
    }
    return apiInternalError(err);
  }
});
