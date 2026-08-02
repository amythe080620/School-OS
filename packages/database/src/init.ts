import { getServerEnv } from "@school-os/config";
import { runHealthCheck, type HealthCheckResult } from "./health-check";
import { getDatabaseClient } from "./client";

/**
 * Database initialization module.
 *
 * Called once at application startup (apps/api's entry point, once that
 * app exists in a later task). Validates environment configuration
 * (fail-fast, 11_CODING_STANDARDS.md Section 22), establishes the pooled
 * Database Client connection, and runs a health check - refusing to
 * consider the application "ready" if the database (the hard dependency)
 * is unreachable, while tolerating secondary-service degradation per
 * health-check.ts's "degraded" classification.
 */

export interface InitializationResult {
  ready: boolean;
  health: HealthCheckResult;
}

export async function initializeDatabase(): Promise<InitializationResult> {
  // Fail fast on invalid configuration before attempting any connection -
  // a malformed DATABASE_URL should never manifest as a confusing
  // connection-timeout error when a clear validation error is available
  // immediately (11_CODING_STANDARDS.md Section 22).
  getServerEnv();

  // Eagerly establish the pooled connection rather than waiting for first
  // query, so a connection failure surfaces during startup/health-check,
  // not on a user's first request.
  getDatabaseClient();

  const health = await runHealthCheck();

  return {
    ready: health.overall !== "unreachable",
    health,
  };
}
