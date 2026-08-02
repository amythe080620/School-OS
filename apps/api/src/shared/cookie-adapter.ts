import { cookies } from "next/headers";
import type { ServerCookieAdapter } from "@school-os/database";
import { getServerEnv } from "@school-os/config";

/**
 * The single, shared Next.js cookie adapter for the Server Client
 * (packages/database/src/supabase/server-client.ts). Every Route Handler
 * and service that needs cookie-based Supabase access uses this - never a
 * locally re-implemented copy (06_DEVELOPMENT_RULES.md Section 18,
 * 11_CODING_STANDARDS.md Section 4: DRY).
 *
 * SECURITY FINDING (Task 1.7 security review): @supabase/ssr's own
 * DEFAULT_COOKIE_OPTIONS sets `httpOnly: false` -
 * (node_modules/@supabase/ssr/dist/main/utils/constants.js, verified by
 * direct inspection, not assumed). Task 1.7 explicitly requires HttpOnly
 * Cookies (09_SECURITY_GUIDE.md's session security posture) - shipping
 * the library's default unmodified would leave the session cookie
 * readable by client-side JavaScript, a real XSS-adjacent risk. Every
 * cookie set through this adapter explicitly overrides httpOnly to true,
 * and secure to true outside local development (NODE_ENV !== "development"),
 * regardless of what the library or caller supplies.
 */
export async function createSecureCookieAdapter(
  overrides: { maxAge?: number } = {},
): Promise<ServerCookieAdapter> {
  const cookieStore = await cookies();
  const isProduction = getServerEnv().NODE_ENV === "production";

  return {
    getAll: () => cookieStore.getAll(),
    setAll: (cookiesToSet) => {
      for (const { name, value, options } of cookiesToSet) {
        cookieStore.set(name, value, {
          ...(options ?? {}),
          ...(overrides.maxAge !== undefined ? { maxAge: overrides.maxAge } : {}),
          httpOnly: true,
          secure: isProduction,
        });
      }
    },
  };
}
