import { requirePermission } from "../../../../../modules/rbac/guards/require-permission";
import { createDashboardConfigSchema } from "@school-os/shared-validation";
import {
  listMyDashboardConfigs,
  saveDashboardConfig,
  ReportingAccessError,
} from "../../../../../modules/reporting/services/reporting-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

export const GET = requirePermission("report:read", async (context) => {
  try {
    const configs = await listMyDashboardConfigs(context.schoolId, context.userId);
    return apiSuccess(configs);
  } catch (err) {
    return apiInternalError(err);
  }
});

export const POST = requirePermission("report:create", async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = createDashboardConfigSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid dashboard configuration data.");
    }
    const saved = await saveDashboardConfig(parsed.data, context.schoolId, context.userId);
    return apiSuccess(saved, 201);
  } catch (err) {
    if (err instanceof ReportingAccessError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});
