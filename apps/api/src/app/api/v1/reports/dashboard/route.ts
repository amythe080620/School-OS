import { requirePermission } from "../../../../../modules/rbac/guards/require-permission";
import { dashboardSummaryQuerySchema } from "@school-os/shared-validation";
import {
  getManagementDashboard,
  ReportingAccessError,
} from "../../../../../modules/reporting/services/reporting-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

export const GET = requirePermission("report:read", async (context, request) => {
  try {
    const params = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = dashboardSummaryQuerySchema.safeParse(params);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid query parameters.");
    }
    const summary = await getManagementDashboard(
      parsed.data,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(summary);
  } catch (err) {
    if (err instanceof ReportingAccessError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});
