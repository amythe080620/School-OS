import { z } from "zod";
import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  setStudentStatus,
  CrossTenantStudentAccessError,
} from "../../../../../../modules/student/services/student-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

const statusSchema = z.object({ status: z.enum(["active", "inactive"]) });

export const POST = requirePermission("student:update", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const body = await request.json().catch(() => null);
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "status must be 'active' or 'inactive'.");
    }
    const student = await setStudentStatus(
      id,
      parsed.data.status,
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
    return apiInternalError(err);
  }
});
