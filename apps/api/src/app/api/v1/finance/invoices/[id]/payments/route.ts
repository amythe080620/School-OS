import { requirePermission } from "../../../../../../../modules/rbac/guards/require-permission";
import {
  getInvoicePayments,
  InvoiceNotFoundError,
  FinanceCrossTenantAccessError,
} from "../../../../../../../modules/finance/services/finance-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../../shared/response";

export const GET = requirePermission("fee:read", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const payments = await getInvoicePayments(
      id,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(payments);
  } catch (err) {
    if (err instanceof InvoiceNotFoundError || err instanceof FinanceCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Invoice not found.");
    }
    return apiInternalError(err);
  }
});
