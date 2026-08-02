import { NextRequest, NextResponse } from "next/server";
import { getServerClient } from "@school-os/database";
import { createSecureCookieAdapter } from "../../../../../shared/cookie-adapter";
import { recordAuthAuditEntry } from "../../../../../modules/auth/audit";
import { getClientEnv } from "@school-os/config";

/**
 * GET /v1/auth/verify-email — the callback URL Supabase's verification
 * email links to (token_hash + type query params, Supabase's standard
 * email-link verification pattern). Unauthenticated by nature - the
 * token_hash itself is the proof of ownership.
 *
 * Redirects to a frontend confirmation screen rather than returning JSON,
 * since this endpoint is reached by a user clicking a link in their email
 * client, not by a fetch() call. Uses the shared, security-reviewed
 * cookie adapter (see apps/api/src/shared/cookie-adapter.ts).
 */
export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  const appUrl = getClientEnv().NEXT_PUBLIC_APP_URL;

  if (!tokenHash || type !== "email") {
    return NextResponse.redirect(new URL("/verify-email?status=invalid", appUrl));
  }

  const adapter = await createSecureCookieAdapter();
  const client = getServerClient(adapter);

  const { data, error } = await client.auth.verifyOtp({ token_hash: tokenHash, type: "email" });

  if (error || !data.user) {
    return NextResponse.redirect(new URL("/verify-email?status=failed", appUrl));
  }

  await recordAuthAuditEntry({ action: "email_verified", actorUserId: data.user.id });

  return NextResponse.redirect(new URL("/verify-email?status=success", appUrl));
}
