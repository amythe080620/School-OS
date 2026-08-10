import { requirePermission } from "../../../../../modules/rbac/guards/require-permission";
import { assignFeeSchema } from "@school-os/shared-validation";
import {
  assignFee,
  FeeStructureNotFoundError,
  StudentNotFoundError,
  DuplicateFeeAssignmentError,
  FinanceCrossTenantAccessError,
} from "../../../../../modules/finance/services/finance-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

export const POST = requirePermission("fee:create", async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = assignFeeSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid fee assignment data.");
    }
    const assignment = await assignFee(
      parsed.data,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(assignment, 201);
  } catch (err) {
    if (err instanceof FeeStructureNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { feeStructureId: err.message });
    }
    if (err instanceof StudentNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { studentId: err.message });
    }
    if (err instanceof DuplicateFeeAssignmentError) {
      return apiError("VALIDATION_FAILED", err.message);
    }
    if (err instanceof FinanceCrossTenantAccessError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});
