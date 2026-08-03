import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  restoreBranch,
  CrossTenantBranchAccessError,
} from "../../../../../../modules/branch/services/branch-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

export const POST = requirePermission("branch:delete", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const branch = await restoreBranch(
      id,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(branch);
  } catch (err) {
    if (err instanceof CrossTenantBranchAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Branch not found.");
    }
    return apiInternalError(err);
  }
});
