import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  restoreSection,
  CrossTenantSectionAccessError,
} from "../../../../../../modules/section/services/section-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

export const POST = requirePermission("section:delete", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const section = await restoreSection(
      id,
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
