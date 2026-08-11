import { requirePermission } from "../../../../../modules/rbac/guards/require-permission";
import { studentReportQuerySchema } from "@school-os/shared-validation";
import {
  getStudentReport,
  ReportingAccessError,
} from "../../../../../modules/reporting/services/reporting-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

export const GET = requirePermission("report:read", async (context, request) => {
  try {
    const params = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = studentReportQuerySchema.safeParse(params);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid query parameters.");
    }
    const result = await getStudentReport(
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
    if (err instanceof ReportingAccessError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});
