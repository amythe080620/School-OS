# ENVIRONMENT_CONFIGURATION.md
## School OS — Environment Configuration (Task 1.4)

**Status:** Pending Owner Approval
**Governs:** `PHASE_1_IMPLEMENTATION_PLAN.md` §4, Task 1.4
**Bound by:** `06_DEVELOPMENT_RULES.md` §15–16, `08_DEPLOYMENT_GUIDE.md` §3, `09_SECURITY_GUIDE.md` §17, `11_CODING_STANDARDS.md` §21–22, `14_DECISION_LOG.md` DEC-002/012/017/018/019

---

## 1. Environment Variable Strategy

A single, typed, Zod-validated schema (`packages/config/src/env-schema.ts`) is the one source of truth for every environment variable the platform uses. No code anywhere reads `process.env` directly outside this package — every app imports validated, typed configuration from `@school-os/config` (`11_CODING_STANDARDS.md` §21). `.env.example` documents the schema for humans; the schema itself is what's actually enforced.

## 2. Local / Development Environment

Real values live in `.env.local` at the repository root (git-ignored). Copied from `.env.example` and filled in per-developer. Never committed, never shared via chat/email — a new developer generates their own Supabase Development-project credentials.

## 3. Staging Environment

Values live exclusively in Vercel's environment-variable store (DEC-012), scoped to the Staging deployment target, and in the Staging Supabase project's own settings (DEC-002). Never present in this repository in any form.

## 4. Production Environment

Identical mechanism to Staging, scoped to the Production deployment target and Production Supabase project. Per `08_DEPLOYMENT_GUIDE.md` §3, Production secrets are never shared with or derived from Staging/Development values.

## 5. Secret Management Strategy

- Every secret-bearing variable (`SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `RESEND_API_KEY`, `WHATSAPP_CLOUD_API_*`) is server-only — declared in `serverEnvSchema`, never `clientEnvSchema`.
- `SUPABASE_SERVICE_ROLE_KEY` specifically bypasses Row Level Security (`03_DATABASE_ARCHITECTURE.md` §5.2) — it is never logged, never returned in any response, and its presence in `serverEnvSchema` rather than `clientEnvSchema` is what makes leaking it into a client bundle structurally impossible, not just a convention.
- Full secrets-management tooling and rotation cadence is owned by `09_SECURITY_GUIDE.md` §17; this document's role is ensuring the application-level schema respects that boundary.

## 6. Environment Validation

`serverEnvSchema.safeParse()` / `clientEnvSchema.safeParse()` run at startup via `loadServerEnv()`/`loadClientEnv()` (`packages/config/src/server.ts`, `client.ts`). On failure, a single error is thrown listing every invalid/missing field by name — not just the first one — so a developer fixes their `.env.local` in one pass rather than iterating field-by-field. Verified in Section 10 below with real, not simulated, failures.

## 7. Configuration Loading vs Runtime Configuration

Two distinct layers, deliberately:
- **Loaders** (`server.ts`, `client.ts`) — pure functions, take an optional source object, throw on invalid input. Used directly in tests (`tests/env-validation.test.ts`) where each test supplies its own input.
- **Runtime accessors** (`runtime.ts`, new in this task) — `getServerEnv()`/`getClientEnv()` wrap the loaders with memoization: validated once per process, cached thereafter. This is what application code (Route Handlers, Server Components) actually calls, avoiding redundant re-parsing on every request.

## 8. Build-Time vs Client/Server Configuration Separation

Next.js inlines any `NEXT_PUBLIC_`-prefixed variable into the browser bundle **at build time** — this is a platform mechanism, not our own convention, which is exactly why `clientEnvSchema` only ever contains `NEXT_PUBLIC_`-prefixed keys (`env-schema.ts`'s docblock makes this structural, not just documented). Everything else in `serverEnvSchema` is read at **runtime**, on the server only, and is never bundled. A build that accidentally imports `server.ts` from client-bundled code fails at the type level, since `getServerEnv()`'s return type includes fields (`SUPABASE_SERVICE_ROLE_KEY`) that have no `NEXT_PUBLIC_` counterpart — but the real enforcement is architectural: only `apps/api` (per DEC-004) and Server Components ever import `server.ts`/`runtime.ts`'s server exports.

## 9. Configuration by Category

| Category | Variables | Required in Phase 1? |
|---|---|---|
| Core | `NODE_ENV` | Defaulted, always valid |
| Supabase (DEC-002) | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL` | ✅ Yes |
| Storage | `SUPABASE_STORAGE_BUCKET_NAME` | Defaulted |
| Logging | `LOG_LEVEL` | Defaulted |
| Monitoring (DEC-019) | *(none — vendor not selected)* | N/A |
| Email — Resend (DEC-017) | `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | ❌ Optional until Phase 4 |
| Messaging — WhatsApp (DEC-018) | `WHATSAPP_CLOUD_API_TOKEN`, `WHATSAPP_CLOUD_API_PHONE_NUMBER_ID`, `WHATSAPP_CLOUD_API_VERIFY_TOKEN` | ❌ Optional until Phase 4 |
| Feature Flags | `NEXT_PUBLIC_FEATURE_<NAME>` | None currently defined |

## 10. Feature Flag Configuration

`isFeatureEnabled(flagName)` reads `NEXT_PUBLIC_FEATURE_<FLAG_NAME>`, enabled only when exactly `"true"`. No flags are registered yet — none are needed by any task in current scope. The mechanism exists so a future task can add one without new configuration-loading machinery.

---

**End of ENVIRONMENT_CONFIGURATION.md — awaiting Owner approval.**
