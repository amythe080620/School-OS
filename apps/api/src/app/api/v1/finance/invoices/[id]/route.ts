import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  getInvoice,
  InvoiceNotFoundError,
  FinanceCrossTenantAccessError,
} from "../../../../../../modules/finance/services/finance-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

export const GET = requirePermission("fee:read", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 1] ?? "";
    const row = await getInvoice(id, context.schoolId, context.branchId, context.isSuperAdmin);
    return apiSuccess(row);
  } catch (err) {
    if (err instanceof InvoiceNotFoundError || err instanceof FinanceCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Invoice not found.");
    }
    return apiInternalError(err);
  }
});
