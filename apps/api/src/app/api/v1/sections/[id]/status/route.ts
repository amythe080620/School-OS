import { z } from "zod";
import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  setSectionStatus,
  CrossTenantSectionAccessError,
} from "../../../../../../modules/section/services/section-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

const statusSchema = z.object({ status: z.enum(["active", "inactive"]) });

export const POST = requirePermission("section:update", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const body = await request.json().catch(() => null);
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "status must be 'active' or 'inactive'.");
    }
    const section = await setSectionStatus(
      id,
      parsed.data.status,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(section);
  } catch (err) {
    if (err instanceof CrossTenantSectionAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Section not found.");
    }
    return apiInternalError(err);
  }
});
