import { loadServerEnv } from "./server";
import { loadClientEnv } from "./client";
import type { ServerEnv, ClientEnv } from "./env-schema";

/**
 * Runtime configuration accessors.
 *
 * server.ts/client.ts export the *loader* functions (pure, take an optional
 * source, throw on invalid input - ideal for testing, per
 * tests/env-validation.test.ts). This module wraps them with memoization for
 * actual runtime use: validation runs once, at first access, and the same
 * validated object is returned on every subsequent call within the process
 * lifetime - avoiding repeated parsing on every request in apps/api's
 * Route Handlers once that app exists (06_DEVELOPMENT_RULES.md Section 15:
 * configuration accessed through a single, typed configuration-access
 * module - no ad hoc re-parsing scattered through the codebase).
 *
 * Server-only. Never import this file from client-bundled code - import
 * getClientEnv from here only within code that is explicitly safe to bundle
 * (it validates against clientEnvSchema, which contains no secrets, but the
 * module as a whole should still be treated as server-side to keep the
 * import boundary simple and auditable).
 */

let cachedServerEnv: ServerEnv | undefined;
let cachedClientEnv: ClientEnv | undefined;

/**
 * Returns the validated server environment, computing and caching it on
 * first call. Throws the same descriptive, field-by-field error as
 * loadServerEnv on invalid configuration - callers do not need their own
 * try/catch for the common case; letting it throw at startup is the
 * intended fail-fast behavior (11_CODING_STANDARDS.md Section 22).
 */
export function getServerEnv(): ServerEnv {
  if (!cachedServerEnv) {
    cachedServerEnv = loadServerEnv();
  }
  return cachedServerEnv;
}

/**
 * Returns the validated client-safe environment, computing and caching it
 * on first call. Safe to call from Server Components; the returned object
 * contains only NEXT_PUBLIC_-prefixed values by construction (clientEnvSchema).
 */
export function getClientEnv(): ClientEnv {
  if (!cachedClientEnv) {
    cachedClientEnv = loadClientEnv();
  }
  return cachedClientEnv;
}

/**
 * Resets the memoized cache. Test-only - production and development code
 * never needs to invalidate configuration mid-process, since environment
 * variables do not change during a running process's lifetime.
 */
export function __resetRuntimeConfigCacheForTests(): void {
  cachedServerEnv = undefined;
  cachedClientEnv = undefined;
}
