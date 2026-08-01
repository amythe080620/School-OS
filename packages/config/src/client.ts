import { clientEnvSchema, type ClientEnv } from "./env-schema";

/**
 * Validates and loads client-safe configuration only.
 *
 * Every field here is intentionally restricted to NEXT_PUBLIC_-prefixed
 * variables (see env-schema.ts) - this module is safe to import from
 * code that ships in the browser bundle. It never has access to
 * serverEnvSchema's fields (service role keys, API secrets, DB URL).
 */
export function loadClientEnv(source: NodeJS.ProcessEnv = process.env): ClientEnv {
  const result = clientEnvSchema.safeParse(source);

  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");

    throw new Error(
      `Invalid client environment configuration. Fix the following and restart:\n${issues}`,
    );
  }

  return result.data;
}
