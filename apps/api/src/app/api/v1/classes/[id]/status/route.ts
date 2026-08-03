import { z } from "zod";
import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  setClassStatus,
  CrossTenantClassAccessError,
} from "../../../../../../modules/class/services/class-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

const statusSchema = z.object({ status: z.enum(["active", "inactive"]) });

export const POST = requirePermission("class:update", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const body = await request.json().catch(() => null);
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "status must be 'active' or 'inactive'.");
    }
    const schoolClass = await setClassStatus(
      id,
      parsed.data.status,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(schoolClass);
  } catch (err) {
    if (err instanceof CrossTenantClassAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Class not found.");
    }
    return apiInternalError(err);
  }
});
