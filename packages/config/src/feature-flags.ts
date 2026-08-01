/**
 * Generic feature-flag reader.
 *
 * Flags are read from NEXT_PUBLIC_FEATURE_<FLAG_NAME> environment variables
 * so they work identically in client and server code without a separate
 * flag-management service (none has been selected - out of scope for
 * Phase 1). A flag is enabled only when its value is exactly "true".
 *
 * No flags are registered yet, since no feature in the current phase scope
 * requires one; this module exists so a future task can flip a flag on
 * without adding new configuration-loading machinery.
 */
export function isFeatureEnabled(
  flagName: string,
  source: NodeJS.ProcessEnv = process.env,
): boolean {
  const key = `NEXT_PUBLIC_FEATURE_${flagName.toUpperCase()}`;
  return source[key] === "true";
}
