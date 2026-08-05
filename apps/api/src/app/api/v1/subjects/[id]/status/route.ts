import { z } from "zod";
import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  setSubjectStatus,
  CrossTenantSubjectAccessError,
} from "../../../../../../modules/subject/services/subject-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

const statusSchema = z.object({ status: z.enum(["active", "inactive"]) });

export const POST = requirePermission("subject:update", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const body = await request.json().catch(() => null);
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "status must be 'active' or 'inactive'.");
    }
    const subject = await setSubjectStatus(
      id,
      parsed.data.status,
      context.userId,
      context.schoolId,
      context.isSuperAdmin,
    );
    return apiSuccess(subject);
  } catch (err) {
    if (err instanceof CrossTenantSubjectAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Subject not found.");
    }
    return apiInternalError(err);
  }
});
