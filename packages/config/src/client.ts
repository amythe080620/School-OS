import { clientEnvSchema, type ClientEnv } from "./env-schema";

/**
 * Validates and loads client-safe configuration only.
 *
 * Every field here is intentionally restricted to NEXT_PUBLIC_-prefixed
 * variables (see env-schema.ts) - this module is safe to import from
 * code that ships in the browser bundle. It never has access to
 * serverEnvSchema's fields (service role keys, API secrets, DB URL).
 *
 * CRITICAL: each NEXT_PUBLIC_ variable must be referenced as its own
 * literal `process.env.NEXT_PUBLIC_X` expression, not as a dynamic
 * lookup or by passing the whole `process.env` object around. Next.js's
 * bundler only inlines the exact, statically-visible dotted-path
 * expressions it can see at compile time - it does NOT expose a live,
 * fully-populated `process.env` to browser code. Passing `process.env`
 * itself (the previous implementation here) compiles fine and runs fine
 * on the server, but silently returns an empty/undefined object in the
 * browser bundle, since there is nothing statically inlineable about a
 * bare `process.env` reference. This was a real, undiscovered bug -
 * caught via live browser testing (this codebase's Service-layer tests
 * never exercised actual client bundles), not caught by typecheck/lint/
 * build, since all three succeed either way.
 */
function readClientEnvFromProcess(): Record<string, string | undefined> {
  return {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  };
}

export function loadClientEnv(source?: NodeJS.ProcessEnv): ClientEnv {
  const result = clientEnvSchema.safeParse(source ?? readClientEnvFromProcess());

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
