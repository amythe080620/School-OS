import { requireAuth } from "../../../../modules/auth/guards/require-auth";
import { listNotificationsQuerySchema } from "@school-os/shared-validation";
import { listMyNotifications } from "../../../../modules/notification/services/notification-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../shared/response";

/** GET /v1/notifications - the CALLER's own Notification Center feed. */
export const GET = requireAuth(async (context, request) => {
  try {
    const params = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = listNotificationsQuerySchema.safeParse(params);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid query parameters.");
    }
    const result = await listMyNotifications(
      context.userId,
      parsed.data.unreadOnly,
      parsed.data.page,
      parsed.data.pageSize,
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
