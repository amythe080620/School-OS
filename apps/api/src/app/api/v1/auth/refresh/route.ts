import { getServerClient } from "@school-os/database";
import { createSecureCookieAdapter } from "../../../../../shared/cookie-adapter";
import { recordAuthAuditEntry } from "../../../../../modules/auth/audit";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

/**
 * POST /v1/auth/refresh — refresh token rotation
 * (09_SECURITY_GUIDE.md Section 8: rotate-on-use, reuse detection).
 *
 * @supabase/ssr's Server Client already refreshes transparently whenever
 * getUser()/getSession() is called with an expired access token but valid
 * refresh token, rewriting the session cookie automatically - this
 * endpoint exists to make that an explicit, client-triggerable action
 * (Task 1.7 "Refresh Token Handling") and to audit-log the event, rather
 * than relying solely on the implicit refresh-on-next-request behavior.
 *
 * Uses the shared, security-reviewed cookie adapter (see
 * apps/api/src/shared/cookie-adapter.ts).
 */
export async function POST() {
  try {
    const adapter = await createSecureCookieAdapter();
    const client = getServerClient(adapter);

    const {
      data: { session },
      error,
    } = await client.auth.refreshSession();

    if (error || !session) {
      return apiError(
        "AUTH_SESSION_EXPIRED",
        "Session could not be refreshed. Please log in again.",
      );
    }

    await recordAuthAuditEntry({ action: "session_refreshed", actorUserId: session.user.id });

    return apiSuccess({ refreshed: true, expiresAt: session.expires_at });
  } catch (err) {
    return apiInternalError(err);
  }
}
