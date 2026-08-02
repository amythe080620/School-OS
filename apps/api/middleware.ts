import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getClientEnv } from "@school-os/config";

/**
 * Next.js Middleware — runs on the Edge runtime for every request.
 *
 * IMPORTANT ARCHITECTURAL NOTE: this is NOT the full Tenant Context
 * Middleware described in 02_SYSTEM_ARCHITECTURE.md Section 4.4. That
 * middleware's job (resolve School/Branch from the authenticated user,
 * reject if unresolvable) requires a Postgres query via Drizzle
 * (packages/database), which depends on Node.js APIs the Edge runtime
 * does not provide - Next.js Edge Middleware cannot run postgres.js.
 *
 * This file does only what the Edge runtime CAN do well and is the
 * officially-recommended @supabase/ssr pattern for Next.js: keep the
 * Supabase session cookie fresh on every request (transparently
 * refreshing an expired access token using the refresh token, before the
 * request reaches a Route Handler). The actual database-backed Tenant
 * Context resolution happens in
 * apps/api/src/modules/auth/guards/require-auth.ts, applied at the start
 * of every protected Route Handler, which runs in the Node.js runtime.
 *
 * The end-to-end guarantee from 02_SYSTEM_ARCHITECTURE.md Section 4.4
 * ("no tenant-less request path for authenticated operations") still
 * holds - it is enforced by requireAuth on every protected route, not by
 * this file. This file's job is narrower: make sure the session itself is
 * valid and current before that check even runs.
 */
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const env = getClientEnv();

  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            // SECURITY FIX (Task 1.7 security review, same finding as
            // apps/api/src/shared/cookie-adapter.ts): @supabase/ssr's
            // DEFAULT_COOKIE_OPTIONS sets httpOnly:false. This is the more
            // critical of the two fix sites since middleware runs on every
            // request - an unfixed version here would silently downgrade
            // the cookie's security flags on every transparent refresh,
            // even if every Route Handler's own cookie-setting were correct.
            response.cookies.set(name, value, {
              ...options,
              httpOnly: true,
              secure: env.NEXT_PUBLIC_APP_URL.startsWith("https://"),
            });
          }
        },
      },
    },
  );

  // Triggers a transparent refresh if the access token is expired and a
  // valid refresh token exists - the cookie is rewritten via setAll above
  // as a side effect. Deliberately discards the return value: this
  // middleware's only job is keeping the cookie current, not authorizing
  // the request (that's requireAuth's job, per this file's docblock).
  await supabase.auth.getUser();

  return response;
}

/**
 * Runs on every request except static assets - matches Next.js's own
 * recommended matcher pattern for this exact use case.
 */
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
