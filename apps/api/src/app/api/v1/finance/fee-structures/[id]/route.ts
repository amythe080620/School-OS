import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import { updateFeeStructureSchema } from "@school-os/shared-validation";
import {
  getFeeStructureWithItems,
  updateFeeStructure,
  FeeStructureNotFoundError,
  FinanceCrossTenantAccessError,
} from "../../../../../../modules/finance/services/finance-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

function idFromPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 1] ?? "";
}

export const GET = requirePermission("fee:read", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const result = await getFeeStructureWithItems(
      id,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(result);
  } catch (err) {
    if (err instanceof FeeStructureNotFoundError || err instanceof FinanceCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Fee Structure not found.");
    }
    return apiInternalError(err);
  }
});

export const PATCH = requirePermission("fee:update", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = updateFeeStructureSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid fee structure data.");
    }
    const updated = await updateFeeStructure(
      id,
      parsed.data,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(updated);
  } catch (err) {
    if (err instanceof FeeStructureNotFoundError || err instanceof FinanceCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Fee Structure not found.");
    }
    return apiInternalError(err);
  }
});
