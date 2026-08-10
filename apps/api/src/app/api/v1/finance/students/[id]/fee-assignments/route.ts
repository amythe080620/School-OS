import { requirePermission } from "../../../../../../../modules/rbac/guards/require-permission";
import {
  getStudentFeeAssignments,
  StudentNotFoundError,
  FinanceCrossTenantAccessError,
} from "../../../../../../../modules/finance/services/finance-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../../shared/response";

export const GET = requirePermission("fee:read", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const studentId = parts[parts.length - 2] ?? "";
    const assignments = await getStudentFeeAssignments(
      studentId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(assignments);
  } catch (err) {
    if (err instanceof StudentNotFoundError || err instanceof FinanceCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Student not found.");
    }
    return apiInternalError(err);
  }
});
