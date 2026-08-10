import { requirePermission } from "../../../../../modules/rbac/guards/require-permission";
import { recordPaymentSchema, listPaymentsQuerySchema } from "@school-os/shared-validation";
import {
  recordPayment,
  listPaymentsForCaller,
  InvoiceNotFoundError,
  PaymentExceedsOutstandingBalanceError,
  FinanceCrossTenantAccessError,
} from "../../../../../modules/finance/services/finance-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

export const GET = requirePermission("payment:read", async (context, request) => {
  try {
    const params = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = listPaymentsQuerySchema.safeParse(params);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid query parameters.");
    }
    const result = await listPaymentsForCaller(
      parsed.data,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess({
      items: result.rows,
      page: parsed.data.page,
      pageSize: parsed.data.pageSize,
      total: result.total,
      totalPages: Math.max(1, Math.ceil(result.total / parsed.data.pageSize)),
    });
  } catch (err) {
    return apiInternalError(err);
  }
});

export const POST = requirePermission("payment:create", async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = recordPaymentSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid payment data.", fields);
    }
    const result = await recordPayment(
      parsed.data,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(result, result.wasAlreadyRecorded ? 200 : 201);
  } catch (err) {
    if (err instanceof InvoiceNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { invoiceId: err.message });
    }
    if (err instanceof PaymentExceedsOutstandingBalanceError) {
      return apiError("VALIDATION_FAILED", err.message, { amount: err.message });
    }
    if (err instanceof FinanceCrossTenantAccessError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});
