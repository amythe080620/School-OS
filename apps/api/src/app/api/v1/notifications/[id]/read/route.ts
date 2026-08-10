import { requireAuth } from "../../../../../../modules/auth/guards/require-auth";
import {
  markNotificationRead,
  NotificationCrossTenantAccessError,
} from "../../../../../../modules/notification/services/notification-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

export const POST = requireAuth(async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const updated = await markNotificationRead(id, context.userId);
    return apiSuccess(updated);
  } catch (err) {
    if (err instanceof NotificationCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Notification not found.");
    }
    return apiInternalError(err);
  }
});
