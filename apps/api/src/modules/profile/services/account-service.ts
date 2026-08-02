import { getServerClient } from "@school-os/database";
import { createSecureCookieAdapter } from "../../../shared/cookie-adapter";
import { recordAuthAuditEntry } from "../../auth/audit";

/**
 * Account Service (Task 1.9) — Change Password.
 *
 * Distinct from auth-service.ts's completePasswordReset (Task 1.7): that
 * flow is for a user who has FORGOTTEN their password and is acting on a
 * short-lived recovery session from an emailed link. This flow is for an
 * already-fully-authenticated user deliberately changing their own known
 * password - same underlying Supabase Auth updateUser() call, different
 * caller context and different audit action, which is why this is a
 * separate function rather than a parameter added to
 * completePasswordReset (keeping each function's precondition explicit
 * and simple, per 06_DEVELOPMENT_RULES.md Section 21 KISS).
 *
 * Uses the shared, security-reviewed cookie adapter
 * (apps/api/src/shared/cookie-adapter.ts), consistent with every other
 * Supabase-cookie interaction in this codebase.
 */
export async function changeOwnPassword(
  userId: string,
  newPassword: string,
): Promise<{ success: true } | { success: false; message: string }> {
  const adapter = await createSecureCookieAdapter();
  const client = getServerClient(adapter);

  const { data, error } = await client.auth.updateUser({ password: newPassword });

  if (error || !data.user) {
    return { success: false, message: error?.message ?? "Could not change password." };
  }

  await recordAuthAuditEntry({ action: "password_changed", actorUserId: userId });

  return { success: true };
}
