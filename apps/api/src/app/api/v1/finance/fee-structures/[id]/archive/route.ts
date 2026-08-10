import { requirePermission } from "../../../../../../../modules/rbac/guards/require-permission";
import {
  archiveFeeStructure,
  FeeStructureNotFoundError,
  FinanceCrossTenantAccessError,
} from "../../../../../../../modules/finance/services/finance-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../../shared/response";

export const POST = requirePermission("fee:delete", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const row = await archiveFeeStructure(
      id,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(row);
  } catch (err) {
    if (err instanceof FeeStructureNotFoundError || err instanceof FinanceCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Fee Structure not found.");
    }
    return apiInternalError(err);
  }
});
