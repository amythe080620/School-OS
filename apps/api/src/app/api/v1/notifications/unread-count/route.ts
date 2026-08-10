import { requireAuth } from "../../../../../modules/auth/guards/require-auth";
import { getMyUnreadCount } from "../../../../../modules/notification/services/notification-service";
import { apiSuccess, apiInternalError } from "../../../../../shared/response";

export const GET = requireAuth(async (context) => {
  try {
    const count = await getMyUnreadCount(context.userId);
    return apiSuccess({ count });
  } catch (err) {
    return apiInternalError(err);
  }
});
