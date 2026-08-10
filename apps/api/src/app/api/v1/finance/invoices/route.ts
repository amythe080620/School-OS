import { requirePermission } from "../../../../../modules/rbac/guards/require-permission";
import { createInvoiceSchema, listInvoicesQuerySchema } from "@school-os/shared-validation";
import {
  createInvoice,
  listInvoicesForCaller,
  FeeAssignmentNotFoundError,
  FinanceCrossTenantAccessError,
} from "../../../../../modules/finance/services/finance-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

export const GET = requirePermission("fee:read", async (context, request) => {
  try {
    const params = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = listInvoicesQuerySchema.safeParse(params);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid query parameters.");
    }
    const result = await listInvoicesForCaller(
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

export const POST = requirePermission("fee:create", async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = createInvoiceSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid invoice data.", fields);
    }
    const newInvoice = await createInvoice(
      parsed.data,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(newInvoice, 201);
  } catch (err) {
    if (err instanceof FeeAssignmentNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { feeAssignmentId: err.message });
    }
    if (err instanceof FinanceCrossTenantAccessError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});
