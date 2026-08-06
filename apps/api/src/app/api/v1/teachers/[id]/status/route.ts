import { z } from "zod";
import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  setTeacherStatus,
  CrossTenantTeacherAccessError,
} from "../../../../../../modules/teacher/services/teacher-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

const statusSchema = z.object({ status: z.enum(["active", "inactive"]) });

export const POST = requirePermission("teacher:update", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const body = await request.json().catch(() => null);
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "status must be 'active' or 'inactive'.");
    }
    const teacher = await setTeacherStatus(
      id,
      parsed.data.status,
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
    return apiInternalError(err);
  }
});
