import { requirePermission } from "../../../../../modules/rbac/guards/require-permission";
import { updateStudentSchema } from "@school-os/shared-validation";
import {
  getStudent,
  updateStudent,
  CrossTenantStudentAccessError,
  RollNumberTakenError,
} from "../../../../../modules/student/services/student-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

function idFromPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 1] ?? "";
}

export const GET = requirePermission("student:read", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const student = await getStudent(id, context.schoolId, context.branchId, context.isSuperAdmin);
    return apiSuccess(student);
  } catch (err) {
    if (err instanceof CrossTenantStudentAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Student not found.");
    }
    return apiInternalError(err);
  }
});

export const PATCH = requirePermission("student:update", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = updateStudentSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid student data.", fields);
    }
    const student = await updateStudent(
      id,
      parsed.data,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(student);
  } catch (err) {
    if (err instanceof CrossTenantStudentAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Student not found.");
    }
    if (err instanceof RollNumberTakenError) {
      return apiError("VALIDATION_FAILED", err.message, { rollNumber: err.message });
    }
    return apiInternalError(err);
  }
});
