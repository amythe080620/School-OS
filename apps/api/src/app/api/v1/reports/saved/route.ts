import { requirePermission } from "../../../../../modules/rbac/guards/require-permission";
import { createSavedReportSchema } from "@school-os/shared-validation";
import {
  listMySavedReports,
  saveReport,
  ReportingAccessError,
} from "../../../../../modules/reporting/services/reporting-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

export const GET = requirePermission("report:read", async (context) => {
  try {
    const reports = await listMySavedReports(context.schoolId, context.userId);
    return apiSuccess(reports);
  } catch (err) {
    return apiInternalError(err);
  }
});

export const POST = requirePermission("report:create", async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = createSavedReportSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid saved report data.");
    }
    const saved = await saveReport(parsed.data, context.schoolId, context.userId);
    return apiSuccess(saved, 201);
  } catch (err) {
    if (err instanceof ReportingAccessError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});
