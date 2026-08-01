import { serverEnvSchema, type ServerEnv } from "./env-schema";

/**
 * Validates and loads server-only configuration.
 *
 * Fails fast with a clear, actionable error at startup if any required
 * variable is missing or malformed - per 06_DEVELOPMENT_RULES.md Section 16
 * and 11_CODING_STANDARDS.md Section 22 (startup validation, no silent
 * fallback to an invalid state).
 *
 * This function must be called exactly once, at application startup
 * (e.g. imported by apps/api's entry point). It never runs in code that
 * could be bundled for the client.
 */
export function loadServerEnv(source: NodeJS.ProcessEnv = process.env): ServerEnv {
  const result = serverEnvSchema.safeParse(source);

  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");

    throw new Error(
      `Invalid server environment configuration. Fix the following and restart:\n${issues}`,
    );
  }

  return result.data;
}
