import { eq, and, isNull } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";

/**
 * Session Service.
 *
 * Manages user_session METADATA rows (03_DATABASE_ARCHITECTURE.md's
 * addition documented in schema/session.ts) - never the actual session
 * tokens, which Supabase Auth owns entirely (DEC-005,
 * 09_SECURITY_GUIDE.md Section 8). This service exists specifically to
 * support 09_SECURITY_GUIDE.md Section 7's force-logout capability and
 * Task 1.7's "Device Session Tracking" requirement: a record of which
 * devices/sessions exist for a user, independent of Supabase's own
 * internal session storage.
 */

export interface RecordSessionInput {
  userId: string;
  schoolId: string | null;
  supabaseSessionId: string;
  deviceInfo?: string | undefined;
  ipAddress?: string | undefined;
}

/** Called once, right after a successful login, to track the new session. */
export async function recordSession(input: RecordSessionInput): Promise<void> {
  const db = getDatabaseClient();

  await db.insert(schema.userSession).values({
    userId: input.userId,
    schoolId: input.schoolId,
    supabaseSessionId: input.supabaseSessionId,
    deviceInfo: input.deviceInfo,
    ipAddress: input.ipAddress,
  });
}

/** Called on every authenticated request to keep last-seen recency accurate for the device-session list. */
export async function touchSession(supabaseSessionId: string): Promise<void> {
  const db = getDatabaseClient();

  await db
    .update(schema.userSession)
    .set({ lastSeenAt: new Date() })
    .where(
      and(
        eq(schema.userSession.supabaseSessionId, supabaseSessionId),
        isNull(schema.userSession.revokedAt),
      ),
    );
}

/**
 * Marks a session metadata row revoked. This does NOT itself invalidate
 * the underlying Supabase session - callers (the logout Route Handler)
 * revoke the actual Supabase session via the Admin Client separately, then
 * call this to keep our own metadata in sync, per the two-part
 * revocation already documented in 09_SECURITY_GUIDE.md Section 7.
 */
export async function revokeSession(supabaseSessionId: string): Promise<void> {
  const db = getDatabaseClient();

  await db
    .update(schema.userSession)
    .set({ revokedAt: new Date() })
    .where(eq(schema.userSession.supabaseSessionId, supabaseSessionId));
}

/**
 * Revokes every active session metadata row for a user. Used by logout
 * (auth-service.ts) rather than revokeSession(supabaseSessionId) above,
 * since reliably resolving "which specific session is this request's"
 * requires a Supabase Admin API call this codebase does not make an
 * unverified guess at (see auth-service.ts's logout() docblock) -
 * revoking by userId is a correct, simpler substitute for Task 1.7's
 * single-session-per-login model. Selective per-device revocation
 * (keeping other devices logged in) is a follow-up once a verified
 * session-correlation mechanism exists.
 */
export async function revokeAllSessionsForUser(userId: string): Promise<void> {
  const db = getDatabaseClient();

  await db
    .update(schema.userSession)
    .set({ revokedAt: new Date() })
    .where(and(eq(schema.userSession.userId, userId), isNull(schema.userSession.revokedAt)));
}

/** Lists a user's active (non-revoked) sessions - the data behind a future "manage devices" screen. */
export async function listActiveSessions(userId: string) {
  const db = getDatabaseClient();

  return db
    .select()
    .from(schema.userSession)
    .where(and(eq(schema.userSession.userId, userId), isNull(schema.userSession.revokedAt)));
}

/**
 * Terminates one specific session by its own row id (Task 1.9 "Session
 * Termination" - distinct from revokeAllSessionsForUser's all-sessions
 * logout). Requires the caller's own userId to match the session's
 * owner - the same own-resource-only boundary already established for
 * modules/profile's services - so a user can never terminate another
 * user's session by guessing/enumerating a session id, even though the
 * id itself carries no other user's secret data.
 *
 * Returns false (rather than throwing) when the session doesn't exist or
 * doesn't belong to the caller - the Route Handler maps this to a
 * uniform not-found response, never distinguishing "wrong owner" from
 * "doesn't exist" (09_SECURITY_GUIDE.md Section 5.4's non-disclosure
 * principle, applied here to session enumeration).
 */
export async function revokeSessionByRowId(userId: string, sessionRowId: string): Promise<boolean> {
  const db = getDatabaseClient();

  const result = await db
    .update(schema.userSession)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(schema.userSession.id, sessionRowId),
        eq(schema.userSession.userId, userId),
        isNull(schema.userSession.revokedAt),
      ),
    )
    .returning({ id: schema.userSession.id });

  return result.length > 0;
}
