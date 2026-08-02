import { requireAuth } from "../../../../modules/auth/guards/require-auth";
import { listActiveSessions } from "../../../../modules/auth/services/session-service";
import { apiSuccess, apiInternalError } from "../../../../shared/response";

/**
 * GET /v1/sessions — the caller's own active sessions/devices (Task 1.9
 * "Active Sessions" / "Device List"). Never returns supabaseSessionId
 * (an internal correlation value, data-minimization per
 * 09_SECURITY_GUIDE.md Section 26) - only what a device-management UI
 * actually needs to display and act on.
 */
export const GET = requireAuth(async (context) => {
  try {
    const sessions = await listActiveSessions(context.userId);
    return apiSuccess(
      sessions.map((s) => ({
        id: s.id,
        deviceInfo: s.deviceInfo,
        ipAddress: s.ipAddress,
        lastSeenAt: s.lastSeenAt.toISOString(),
        createdAt: s.createdAt.toISOString(),
      })),
    );
  } catch (err) {
    return apiInternalError(err);
  }
});
