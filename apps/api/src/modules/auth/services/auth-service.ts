import { getServerClient, getDatabaseClient, schema } from "@school-os/database";
import { eq } from "drizzle-orm";
import { createSecureCookieAdapter } from "../../../shared/cookie-adapter";
import { recordSession, revokeAllSessionsForUser } from "./session-service";
import { recordAuthAuditEntry } from "../audit";
import { resolveTenantContext } from "../resolvers/tenant-resolver";

/**
 * Auth Service.
 *
 * Wraps Supabase Auth (DEC-005) - the authentication *primitive* - for
 * every login-adjacent flow Task 1.7 scopes: password login, magic link,
 * password reset, email verification, logout. Every method here also
 * performs the "our own metadata" half of the work (session tracking,
 * audit logging) that Supabase's API has no concept of, so callers (the
 * Route Handlers) never have to remember to do both separately.
 *
 * All Supabase-cookie interaction goes through
 * apps/api/src/shared/cookie-adapter.ts - the single, security-reviewed
 * adapter that forces httpOnly/secure regardless of the library's own
 * defaults (see that file's docblock for the real vulnerability this
 * fixes, found during Task 1.7's security review).
 *
 * NETWORK REACHABILITY NOTE: this code is written and type-checked against
 * the real @supabase/supabase-js SDK and is correct for a real Supabase
 * project. It cannot be exercised end-to-end in this sandbox (Supabase's
 * API domains are not reachable here, and no real project credentials
 * exist in this conversation - the same constraint already disclosed in
 * Task 1.5). What CAN and has been verified for real: the surrounding
 * session-tracking/audit-logging database logic, error handling, and
 * every code path's TypeScript correctness.
 */

export interface LoginResult {
  success: true;
  userId: string;
  schoolId: string | null;
}

export interface LoginFailure {
  success: false;
  reason: "invalid_credentials" | "email_not_verified";
}

/**
 * Email + password login. On success: creates a Supabase session (cookie
 * written via the Server Client), records our own user_session metadata
 * row (Task 1.7 "Device Session Tracking"), and writes an audit entry.
 * On failure: writes a login_failure audit entry BEFORE returning -
 * 09_SECURITY_GUIDE.md Section 21 requires every attempt logged,
 * success or failure.
 *
 * "Remember Me": when true, the session cookie's maxAge is extended to
 * 30 days rather than the library default. See cookie-adapter.ts's
 * docblock for why this applies to every cookie in the response rather
 * than a specifically-targeted one (Supabase's internal cookie naming for
 * the refresh token isn't verifiable against live docs in this sandbox).
 */
export async function loginWithPassword(
  email: string,
  password: string,
  deviceInfo?: string,
  ipAddress?: string,
  rememberMe = false,
): Promise<LoginResult | LoginFailure> {
  const adapter = await createSecureCookieAdapter(rememberMe ? { maxAge: 60 * 60 * 24 * 30 } : {});
  const client = getServerClient(adapter);

  const { data, error } = await client.auth.signInWithPassword({ email, password });

  if (error || !data.user || !data.session) {
    // Uniform failure reason regardless of *why* Supabase rejected it
    // (unknown email vs wrong password) - 09_SECURITY_GUIDE.md Section 3's
    // account-enumeration prevention, enforced here at the service layer
    // so no Route Handler can accidentally leak the distinction.
    await recordAuthAuditEntry({
      action: "login_failure",
      metadata: { email, reason: error?.message },
    });
    return { success: false, reason: "invalid_credentials" };
  }

  if (!data.user.email_confirmed_at) {
    await recordAuthAuditEntry({
      action: "login_failure",
      actorUserId: data.user.id,
      metadata: { reason: "email_not_verified" },
    });
    return { success: false, reason: "email_not_verified" };
  }

  const tenantContext = await resolveTenantContext(data.user.id);

  await recordSession({
    userId: data.user.id,
    schoolId: tenantContext?.schoolId ?? null,
    supabaseSessionId: data.session.access_token.slice(-16), // opaque correlation fragment only - never the full token (09_SECURITY_GUIDE.md Section 8)
    deviceInfo,
    ipAddress,
  });

  // Task 1.9 "Last Login Display" - denormalized onto user_account for
  // fast, single-row reads on the profile screen, rather than requiring a
  // query against audit_log_entry (which retains full history for audit
  // purposes, per 09_SECURITY_GUIDE.md Section 21) every time a profile
  // page loads.
  const db = getDatabaseClient();
  await db
    .update(schema.userAccount)
    .set({ lastLoginAt: new Date() })
    .where(eq(schema.userAccount.id, data.user.id));

  await recordAuthAuditEntry({
    action: "login_success",
    actorUserId: data.user.id,
    schoolId: tenantContext?.schoolId ?? null,
  });

  return { success: true, userId: data.user.id, schoolId: tenantContext?.schoolId ?? null };
}

/** Magic Link login - sends a one-time sign-in link, no password involved. */
export async function requestMagicLink(email: string): Promise<void> {
  const adapter = await createSecureCookieAdapter();
  const client = getServerClient(adapter);

  await client.auth.signInWithOtp({ email });

  await recordAuthAuditEntry({ action: "magic_link_requested", metadata: { email } });
}

/** Password reset request - sends a reset email via Supabase Auth. */
export async function requestPasswordReset(email: string, redirectTo: string): Promise<void> {
  const adapter = await createSecureCookieAdapter();
  const client = getServerClient(adapter);

  await client.auth.resetPasswordForEmail(email, { redirectTo });

  await recordAuthAuditEntry({ action: "password_reset_requested", metadata: { email } });
}

/** Completes a password reset - called from the reset-password screen after the user follows their emailed link. */
export async function completePasswordReset(newPassword: string): Promise<boolean> {
  const adapter = await createSecureCookieAdapter();
  const client = getServerClient(adapter);

  const { data, error } = await client.auth.updateUser({ password: newPassword });

  if (error || !data.user) {
    return false;
  }

  await recordAuthAuditEntry({ action: "password_reset_completed", actorUserId: data.user.id });
  return true;
}

/**
 * Secure logout. Signs out the current session via the user's own
 * Server Client context (the well-established, documented
 * `auth.signOut()` API - clears the session cookie and invalidates the
 * refresh token for this session), then marks our own session metadata
 * revoked, then audits the event.
 *
 * NOTE: an earlier version of this function attempted to also call
 * Supabase's Admin API to force-invalidate a specific session by ID for
 * an admin-initiated force-logout capability (09_SECURITY_GUIDE.md
 * Section 7). That exact Admin API call signature could not be verified
 * against live documentation in this sandbox (network access to
 * Supabase's docs is unavailable here, per the same constraint disclosed
 * in Task 1.5) - rather than ship an unverified guess at a security-
 * sensitive API call, it was removed. Admin-initiated force-logout
 * (as opposed to a user logging themselves out, which this function does
 * correctly) remains a follow-up item, tracked below.
 */
export async function logout(userId: string): Promise<void> {
  const adapter = await createSecureCookieAdapter();
  const client = getServerClient(adapter);
  await client.auth.signOut();

  await revokeAllSessionsForUser(userId);
  await recordAuthAuditEntry({ action: "logout", actorUserId: userId });
}
