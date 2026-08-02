import postgres from "postgres";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { getServerEnv } from "@school-os/config";
import * as schema from "./schema";

/**
 * "Database Client" — the Drizzle-wrapped, connection-pooled Postgres
 * client used exclusively by apps/api's Repository layer
 * (06_DEVELOPMENT_RULES.md Section 23, 11_CODING_STANDARDS.md Section 16).
 *
 * This is a direct Postgres connection (via DATABASE_URL) - it has the same
 * access level as the service role, since it bypasses PostgREST entirely.
 * It relies on Row Level Security (03_DATABASE_ARCHITECTURE.md Section 5.2)
 * being independently correct at the database layer - application code
 * using this client must still apply tenant-scoped WHERE clauses
 * (03_DATABASE_ARCHITECTURE.md Section 1.3's application-layer scoping),
 * exactly as 09_SECURITY_GUIDE.md Section 27 requires: written as if RLS
 * did not exist, so the two layers are independently correct.
 *
 * Connection pooling: sized conservatively for Phase 1 scale
 * (03_DATABASE_ARCHITECTURE.md Section 6.3) - revisited at each Future
 * Growth Strategy stage transition per that same section.
 */

let poolInstance: postgres.Sql | undefined;
let dbInstance: PostgresJsDatabase<typeof schema> | undefined;

export interface DatabaseClientOptions {
  /** Override the pool size — used by tests to keep a tiny local pool. */
  maxConnections?: number;
  /** Override the connection string — used by tests against a local Postgres. */
  connectionString?: string;
}

export function getDatabaseClient(
  options: DatabaseClientOptions = {},
): PostgresJsDatabase<typeof schema> {
  if (dbInstance) {
    return dbInstance;
  }

  const connectionString = options.connectionString ?? getServerEnv().DATABASE_URL;

  poolInstance = postgres(connectionString, {
    max: options.maxConnections ?? 10,
    idle_timeout: 20,
    connect_timeout: 10,
    // Fails fast on connection issues rather than hanging silently -
    // consistent with the fail-closed principle (02_SYSTEM_ARCHITECTURE.md
    // Section 16) applied to infrastructure startup, not just authorization.
    onnotice: () => {
      // Postgres NOTICE messages (e.g., from RLS policy creation) are
      // expected during migrations; suppressed here to keep application
      // logs clean, never suppressed during migration runs (see migrate.ts,
      // which uses its own connection with onnotice logging enabled).
    },
  });

  dbInstance = drizzle(poolInstance, { schema });
  return dbInstance;
}

/** Closes the pool cleanly - used by tests and graceful shutdown handlers. */
export async function closeDatabaseClient(): Promise<void> {
  if (poolInstance) {
    await poolInstance.end();
    poolInstance = undefined;
    dbInstance = undefined;
  }
}
