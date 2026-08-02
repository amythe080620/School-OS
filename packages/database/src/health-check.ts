import { sql } from "drizzle-orm";
import { getDatabaseClient } from "./client";
import { getAdminClient } from "./supabase/admin-client";
import { checkStorageHealth, type StorageHealthResult } from "./storage";
import { checkRealtimeHealth, type RealtimeHealthResult } from "./realtime";
import { translatePostgresError } from "./errors";

export interface HealthCheckResult {
  database: { reachable: boolean; latencyMs?: number; error?: string };
  auth: { reachable: boolean; error?: string };
  storage: StorageHealthResult;
  realtime: RealtimeHealthResult;
  overall: "healthy" | "degraded" | "unreachable";
  checkedAt: string;
}

/**
 * Checks the raw Postgres connection (Database Client / DATABASE_URL) by
 * running a trivial query. Distinct from checking Supabase's Auth API
 * (below) - a direct Postgres connection can succeed even if Supabase's
 * hosted Auth/PostgREST layer is unreachable, and vice versa, so both are
 * checked independently rather than inferring one from the other.
 */
export async function checkDatabaseHealth(): Promise<HealthCheckResult["database"]> {
  const start = Date.now();
  try {
    const db = getDatabaseClient();
    await db.execute(sql`SELECT 1`);
    return { reachable: true, latencyMs: Date.now() - start };
  } catch (err) {
    const translated = translatePostgresError(err);
    return { reachable: false, error: translated.message };
  }
}

/**
 * Checks Supabase Auth reachability via the Admin Client's own health
 * surface (listing users with a page size of 1 - the lightest authenticated
 * call the Admin API exposes, requires zero real users to exist yet, per
 * this task's explicit "Do NOT create users" constraint).
 */
export async function checkAuthHealth(): Promise<HealthCheckResult["auth"]> {
  try {
    const admin = getAdminClient();
    const { error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
    if (error) {
      return { reachable: false, error: error.message };
    }
    return { reachable: true };
  } catch (err) {
    return { reachable: false, error: err instanceof Error ? err.message : "Unknown auth error" };
  }
}

/**
 * Runs every service check in parallel and produces a single, structured
 * report. "healthy" requires every service reachable; "degraded" means the
 * database (the platform's hard dependency) is reachable but a secondary
 * service is not; "unreachable" means the database itself is down, which
 * is a total-outage condition regardless of secondary service status.
 */
export async function runHealthCheck(): Promise<HealthCheckResult> {
  const [database, auth, storage, realtime] = await Promise.all([
    checkDatabaseHealth(),
    checkAuthHealth(),
    checkStorageHealth(),
    checkRealtimeHealth(),
  ]);

  let overall: HealthCheckResult["overall"];
  if (!database.reachable) {
    overall = "unreachable";
  } else if (!auth.reachable || !storage.reachable || !realtime.reachable) {
    overall = "degraded";
  } else {
    overall = "healthy";
  }

  return { database, auth, storage, realtime, overall, checkedAt: new Date().toISOString() };
}

// Allows `npm run db:health` to invoke this directly (ESM-safe check).
if (import.meta.url === `file://${process.argv[1]}`) {
  runHealthCheck().then((result) => {
    console.log(JSON.stringify(result, null, 2));
    process.exit(result.overall === "unreachable" ? 1 : 0);
  });
}
