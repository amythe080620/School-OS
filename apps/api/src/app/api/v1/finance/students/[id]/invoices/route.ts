import { requirePermission } from "../../../../../../../modules/rbac/guards/require-permission";
import {
  getStudentInvoices,
  StudentNotFoundError,
  FinanceCrossTenantAccessError,
} from "../../../../../../../modules/finance/services/finance-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../../shared/response";

export const GET = requirePermission("fee:read", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const studentId = parts[parts.length - 2] ?? "";
    const invoices = await getStudentInvoices(
      studentId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(invoices);
  } catch (err) {
    if (err instanceof StudentNotFoundError || err instanceof FinanceCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Student not found.");
    }
    return apiInternalError(err);
  }
});
