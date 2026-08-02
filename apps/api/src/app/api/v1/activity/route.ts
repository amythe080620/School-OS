import { requireAuth } from "../../../../modules/auth/guards/require-auth";
import { getOwnRecentActivity } from "../../../../modules/activity/services/activity-service";
import { apiSuccess, apiInternalError } from "../../../../shared/response";

/**
 * GET /v1/activity — the caller's own recent activity (Task 1.10's
 * Activity Timeline), sourced from real audit_log_entry data.
 */
export const GET = requireAuth(async (context) => {
  try {
    const activity = await getOwnRecentActivity(context.userId);
    return apiSuccess(activity);
  } catch (err) {
    return apiInternalError(err);
  }
});
