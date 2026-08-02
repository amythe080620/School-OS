import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getClientEnv } from "@school-os/config";

/**
 * "User Client" — uses NEXT_PUBLIC_SUPABASE_ANON_KEY.
 *
 * Fully respects Row Level Security (03_DATABASE_ARCHITECTURE.md
 * Section 5.2) - every query through this client is scoped exactly as
 * strictly as the authenticated user's own RLS policies allow. Safe to
 * construct in browser-bundled code: both inputs (URL, anon key) come from
 * getClientEnv(), which validates only NEXT_PUBLIC_-prefixed values.
 *
 * Uses createBrowserClient (from @supabase/ssr, not the base
 * @supabase/supabase-js createClient) specifically so session state is
 * synchronized via cookies rather than localStorage - required for the
 * Server Client (server-client.ts) to see the same session on the server
 * during SSR, consistent with Next.js's App Router session-sharing model.
 *
 * Not memoized like the Admin/Database clients: browser code may need a
 * fresh client per component-tree mount in React's lifecycle; the
 * underlying @supabase/ssr client itself is cheap to construct and
 * internally reuses the browser's storage-backed session.
 */
export function getUserClient(): SupabaseClient {
  const env = getClientEnv();
  return createBrowserClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}
