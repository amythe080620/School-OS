import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getClientEnv } from "@school-os/config";

/**
 * Minimal cookie-store shape this module needs - matches what
 * @supabase/ssr's createServerClient expects, and what Next.js's
 * `cookies()` (from `next/headers`) satisfies directly. Defined locally
 * rather than importing `next/headers` here, so this package stays
 * testable without a real Next.js request context (see tests/) and does
 * not force every consumer of @school-os/database to resolve Next.js
 * types even where they don't need the Server Client specifically.
 */
export interface ServerCookieAdapter {
  getAll(): Array<{ name: string; value: string }>;
  setAll(cookies: Array<{ name: string; value: string; options?: Record<string, unknown> }>): void;
}

/**
 * "Server Client" — uses NEXT_PUBLIC_SUPABASE_ANON_KEY, cookie-aware.
 *
 * Fully respects Row Level Security, identically to the User Client
 * (user-client.ts) - the distinction is transport, not privilege: this
 * client reads/writes the session via the request's cookies (server-side,
 * per-request), which is what lets a Next.js Server Component or Route
 * Handler see the same authenticated session the browser already
 * established via the User Client - required for the Tenant Context
 * Middleware (02_SYSTEM_ARCHITECTURE.md Section 4.4, built in a later
 * task) to resolve identity server-side before any business logic runs.
 *
 * Never memoized: a new instance is created per request, since the cookie
 * adapter is inherently request-scoped - memoizing this client would leak
 * one request's session into another's, a serious tenant-isolation risk
 * this module is deliberately structured to make impossible.
 */
export function getServerClient(cookies: ServerCookieAdapter): SupabaseClient {
  const env = getClientEnv();

  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookies.setAll(cookiesToSet);
      },
    },
  });
}
