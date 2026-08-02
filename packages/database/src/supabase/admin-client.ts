import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getServerEnv, getClientEnv } from "@school-os/config";

/**
 * "Admin Client" — uses SUPABASE_SERVICE_ROLE_KEY.
 *
 * BYPASSES Row Level Security entirely (03_DATABASE_ARCHITECTURE.md
 * Section 5.2). Server-only, by construction: this module imports
 * getServerEnv (packages/config's server-only accessor), so any attempt to
 * import this file from client-bundled code fails at the type/module level,
 * not just by convention (09_SECURITY_GUIDE.md Section 5's Zero Trust
 * posture applied to the module boundary itself).
 *
 * Used only for platform-level operations that must operate across tenant
 * boundaries under explicit, audited authorization
 * (01_MASTER_HANDBOOK.md Section 9, 09_SECURITY_GUIDE.md Section 5) - e.g.
 * a future Super Admin cross-tenant support action. Ordinary
 * tenant-scoped operations use the User or Server client instead, so that
 * RLS remains the last line of defense (03_DATABASE_ARCHITECTURE.md
 * Section 5.2) rather than being routinely bypassed.
 *
 * The project URL (NEXT_PUBLIC_SUPABASE_URL) is read via getClientEnv()
 * even in this server-only file - it is not a secret (Next.js makes
 * NEXT_PUBLIC_-prefixed variables readable in both server and client
 * contexts by design), only the service role key is server-exclusive.
 */

let adminClientInstance: SupabaseClient | undefined;

export function getAdminClient(): SupabaseClient {
  if (adminClientInstance) {
    return adminClientInstance;
  }

  const serverEnv = getServerEnv();
  const clientEnv = getClientEnv();

  adminClientInstance = createClient(
    clientEnv.NEXT_PUBLIC_SUPABASE_URL,
    serverEnv.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );

  return adminClientInstance;
}
