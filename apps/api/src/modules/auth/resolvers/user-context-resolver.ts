import { getServerClient } from "@school-os/database";
import { createSecureCookieAdapter } from "../../../shared/cookie-adapter";
import type { User } from "@supabase/supabase-js";

/**
 * User Context Resolver.
 *
 * Verifies the request's Supabase session cookie and returns the
 * authenticated identity - the "Auth" step of the fixed request flow
 * (02_SYSTEM_ARCHITECTURE.md Section 6: Gateway -> Auth -> Tenant Context
 * -> Authorization -> Business Logic), always executed before
 * resolveTenantContext (tenant-resolver.ts), never after
 * (02_SYSTEM_ARCHITECTURE.md Section 7's fixed ordering).
 *
 * Uses the shared, security-reviewed cookie adapter
 * (apps/api/src/shared/cookie-adapter.ts) rather than a locally
 * duplicated one - see that file's docblock for the httpOnly/secure
 * vulnerability it fixes.
 */

/**
 * Returns the authenticated Supabase user for the current request, or null
 * if no valid session exists. Never throws on an invalid/missing
 * session - absence of identity is an expected, non-exceptional outcome
 * every caller must handle (typically by returning AUTH_UNAUTHENTICATED,
 * per guards/require-auth.ts).
 */
export async function resolveAuthenticatedUser(): Promise<User | null> {
  const adapter = await createSecureCookieAdapter();
  const client = getServerClient(adapter);

  const {
    data: { user },
    error,
  } = await client.auth.getUser();

  if (error || !user) {
    return null;
  }

  return user;
}
