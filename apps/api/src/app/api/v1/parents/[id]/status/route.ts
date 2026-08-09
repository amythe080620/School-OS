import { z } from "zod";
import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  setParentStatus,
  ParentCrossTenantAccessError,
} from "../../../../../../modules/parent/services/parent-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

const statusSchema = z.object({ status: z.enum(["active", "inactive"]) });

export const POST = requirePermission("parent:update", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const body = await request.json().catch(() => null);
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "status must be 'active' or 'inactive'.");
    }
    const p = await setParentStatus(
      id,
      parsed.data.status,
      context.userId,
      context.schoolId,
      context.isSuperAdmin,
    );
    return apiSuccess(p);
  } catch (err) {
    if (err instanceof ParentCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Parent not found.");
    }
    return apiInternalError(err);
  }
});
