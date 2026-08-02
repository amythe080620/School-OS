import { z } from "zod";

/**
 * Server-only environment schema.
 * Never imported by client-bundled code — see client.ts for the safe subset.
 *
 * Per 09_SECURITY_GUIDE.md Section 17: these values are never committed;
 * they are supplied per-environment (Development/Staging/Production) via
 * .env.local (Development) or the hosting platform's environment store
 * (Staging/Production, per 08_DEPLOYMENT_GUIDE.md Section 3).
 */
export const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  // Supabase (DEC-002) - server-only credentials
  SUPABASE_SERVICE_ROLE_KEY: z
    .string()
    .min(
      1,
      "SUPABASE_SERVICE_ROLE_KEY is required - bypasses RLS, server-only, never exposed to clients",
    ),
  DATABASE_URL: z
    .string()
    .min(
      1,
      "DATABASE_URL is required - direct Postgres connection string for Drizzle ORM (DEC-006)",
    ),

  // Storage (Supabase Storage, reuses Supabase credentials above)
  SUPABASE_STORAGE_BUCKET_NAME: z
    .string()
    .min(1, "SUPABASE_STORAGE_BUCKET_NAME is required")
    .default("school-os-files"),

  // Logging (06_DEVELOPMENT_RULES.md Section 14)
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),

  // Email notification channel - Resend (DEC-017, LOCKED).
  // Optional: the Communication Module that consumes these is Phase 4 scope
  // (07_PHASE_DEVELOPMENT_PLAN.md Section 27.4). Declared now so the shape
  // exists ahead of time; not required to boot the app in earlier phases.
  // If present, RESEND_FROM_EMAIL must be a valid email address; if absent,
  // both are simply undefined - no validation error either way.
  RESEND_API_KEY: z.string().min(1).optional(),
  RESEND_FROM_EMAIL: z.string().email("RESEND_FROM_EMAIL must be a valid email address").optional(),

  // Messaging notification channel - WhatsApp Cloud API (DEC-018, LOCKED).
  // Same optionality rationale as Resend above.
  WHATSAPP_CLOUD_API_TOKEN: z.string().min(1).optional(),
  WHATSAPP_CLOUD_API_PHONE_NUMBER_ID: z.string().min(1).optional(),
  WHATSAPP_CLOUD_API_VERIFY_TOKEN: z.string().min(1).optional(),

  // Monitoring: no vendor selected yet (DEC-019, OPEN). No monitoring-vendor
  // variables are declared until that decision is made - LOG_LEVEL above is
  // the only monitoring-adjacent signal available in Phase 1.
});

/**
 * Client-safe environment schema.
 * Every key MUST be prefixed NEXT_PUBLIC_ per Next.js's build-time inlining
 * convention - this is the mechanism that enforces Client vs Server
 * environment separation structurally, not just by convention.
 */
export const clientEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url("NEXT_PUBLIC_APP_URL must be a valid URL"),

  // Supabase (DEC-002) - safe for client bundles (anon key is RLS-governed, per 03_DATABASE_ARCHITECTURE.md Section 5.2)
  NEXT_PUBLIC_SUPABASE_URL: z.string().url("NEXT_PUBLIC_SUPABASE_URL must be a valid URL"),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1, "NEXT_PUBLIC_SUPABASE_ANON_KEY is required"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type ClientEnv = z.infer<typeof clientEnvSchema>;
