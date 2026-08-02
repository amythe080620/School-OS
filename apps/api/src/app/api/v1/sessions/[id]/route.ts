import { requireAuth } from "../../../../../modules/auth/guards/require-auth";
import { revokeSessionByRowId } from "../../../../../modules/auth/services/session-service";
import { recordAuthAuditEntry } from "../../../../../modules/auth/audit";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

/**
 * DELETE /v1/sessions/[id] — terminates one of the caller's own sessions
 * (Task 1.9 "Session Termination"). Ownership is enforced inside
 * revokeSessionByRowId (session-service.ts), not by trusting the URL
 * segment alone - a user cannot terminate another user's session by
 * guessing/enumerating an id.
 */
export const DELETE = requireAuth(async (context, request) => {
  try {
    const sessionId = request.nextUrl.pathname.split("/").pop();

    if (!sessionId) {
      return apiError("VALIDATION_FAILED", "A session id is required.");
    }

    const revoked = await revokeSessionByRowId(context.userId, sessionId);

    if (!revoked) {
      // Uniform not-found regardless of "doesn't exist" vs "belongs to
      // someone else" - 09_SECURITY_GUIDE.md Section 5.4's non-disclosure
      // principle applied to session enumeration, per
      // session-service.ts's docblock.
      return apiError("RESOURCE_NOT_FOUND", "Session not found.");
    }

    await recordAuthAuditEntry({
      action: "session_terminated",
      actorUserId: context.userId,
      schoolId: context.schoolId,
      metadata: { sessionId },
    });

    return apiSuccess({ terminated: true });
  } catch (err) {
    return apiInternalError(err);
  }
});
