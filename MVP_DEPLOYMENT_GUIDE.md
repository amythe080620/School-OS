# MVP_DEPLOYMENT_GUIDE.md

## School OS — MVP Deployment Guide

**Status:** MVP Release Preparation (post-Phase 2)
**Scope:** Practical, concrete deployment steps for the current implementation (Phase 1 + Phase 2, Tasks 1.1–2.10). This document complements `HANDBOOK/08_DEPLOYMENT_GUIDE.md` (which is deliberately vendor-agnostic and philosophy-level) with the actual commands, variable names, and procedures for the infrastructure already locked in `HANDBOOK/14_DECISION_LOG.md`: **Supabase (DEC-002)** for database/auth/storage, **Vercel (DEC-012)** for hosting, **GitHub (DEC-013)** for source control.

This guide does not redesign anything. It documents what already exists and how to run it.

---

## 1. Architecture Overview

- **Frontend/Backend:** Single Next.js 16 monorepo. `apps/api` is the only backend (DEC-004 — no other app has Route Handlers). `apps/admin-portal` is the primary MVP-facing app; `apps/teacher-portal`, `apps/parent-portal`, `apps/student-portal` are stubs (not built — Phase 2 built only the admin-facing modules, per the School Admin/Branch Head/Super Admin access model).
- **Database:** Single shared PostgreSQL instance via Supabase, Drizzle ORM (DEC-006) for schema/migrations, Row Level Security enabled on every table (46/46 tables, verified in Phase 8's final gate — was 30/30 at MVP/Phase 2, grew as Phases 3-6 added tables).
- **Auth:** Supabase Auth exclusively (DEC-005). No parallel authentication system exists anywhere in the codebase — verified explicitly in Task 2.10.
- **Storage:** Supabase Storage, used for profile photos (School/Branch logos, Teacher/Student/Parent photos) and Student admission documents.
- **Multi-tenancy:** School is the tenant boundary. Branch is a sub-tenant scope within a School. RLS enforces School-level isolation at the database layer on every table; Branch-level scoping (where applicable — Class, Section, Teacher, Student) is enforced at the application Service layer, by design (documented in each module).

---

## 2. Production Environment

Three environments per the locked `08_DEPLOYMENT_GUIDE.md` Section 3: Development → Staging → Production. This guide covers Staging/Production configuration; Development uses `.env.local` from `.env.example`.

Each environment needs its **own** Supabase project and its own Vercel environment variable set — never share a Supabase project between environments.

---

## 3. Environment Variables

Full reference lives in `.env.example` at the repo root (already current, validated by `packages/config/src/env-schema.ts` — the schema is the single source of truth; if they ever disagree, the schema wins).

**Required to boot (app fails fast with a clear Zod error if any are missing):**

| Variable                        | Where it's used                                                                                 | Notes                                                                                                            |
| ------------------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                      | Cookie security (`secure` flag), general behavior                                               | Set to `production` in Vercel                                                                                    |
| `NEXT_PUBLIC_APP_URL`           | Client-side, redirects                                                                          | Full production URL, e.g. `https://app.yourschool.com`                                                           |
| `NEXT_PUBLIC_SUPABASE_URL`      | Client + server Supabase clients                                                                | From Supabase project settings                                                                                   |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client-side Supabase client (RLS-governed, safe to expose)                                      | From Supabase project settings                                                                                   |
| `SUPABASE_SERVICE_ROLE_KEY`     | Server-only admin client (`getAdminClient()`) — used for the User invite flow and health checks | **Never** expose to the client. Bypasses RLS entirely.                                                           |
| `DATABASE_URL`                  | Drizzle ORM direct Postgres connection                                                          | Use the Supabase **connection pooler** URL for the app, and the **direct** connection URL for running migrations |
| `SUPABASE_STORAGE_BUCKET_NAME`  | Photo/document uploads                                                                          | Defaults to `school-os-files` if unset — must exist as a bucket in the Supabase project                          |

**Optional (app boots fine without them):**

`LOG_LEVEL`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `WHATSAPP_CLOUD_API_TOKEN`, `WHATSAPP_CLOUD_API_PHONE_NUMBER_ID`, `WHATSAPP_CLOUD_API_VERIFY_TOKEN`. The Notification/Communication module (Phase 4) is built and dispatches real in-app notifications and Announcements — these email/WhatsApp variables remain unused because no email or WhatsApp delivery channel was built (Notification Service dispatches to the `in_app` channel only; see `packages/database/src/schema/communication.ts`'s docblock). Wiring a real email/SMS provider is a genuine future feature, not a bug.

**Never commit real values.** `.env.local` is git-ignored; Staging/Production values live only in the Supabase project settings and Vercel's environment variable store, scoped per environment.

---

## 4. Supabase Production Configuration

1. **Create a new Supabase project** for Production (separate from Staging/Development).
2. **Enable Row Level Security** — already enabled in every table via the migration scripts (Section 5 below); nothing manual needed here beyond running migrations.
3. **Configure Auth:**
   - Enable Email provider (used for invite links, magic links, password reset — all built in Task 1.7/2.10).
   - Set the Site URL and Redirect URLs to your production domain (`https://app.yourschool.com`) in Supabase Auth settings — required for invite/magic-link/password-reset emails to redirect correctly.
   - Configure the email templates (invite, magic link, password reset) under Auth → Email Templates if you want branded copy; defaults work functionally as-is.
4. **Create the Storage bucket** named to match `SUPABASE_STORAGE_BUCKET_NAME` (default `school-os-files`). Set it to **private** (not public) — access goes through the app's signed-URL/service-role flow, not direct public URLs.
5. **Copy credentials** into your environment variable store (Section 3): Project URL, anon key, service role key, and the two connection strings (pooler + direct) from Database → Connection String.

---

## 5. Database Migration Process

Migrations live in `database/migrations/`, generated and applied via Drizzle Kit + a custom migration runner (`packages/database/src/migrate.ts`) that also applies RLS policies (RLS policies are raw SQL, not expressible in Drizzle's schema DSL, so they're applied as a second step within the same runner).

**To apply migrations to any environment:**

```bash
cd packages/database
export DATABASE_URL="<direct Postgres connection string, not the pooler>"
export SUPABASE_SERVICE_ROLE_KEY="<service role key>"
npx tsx src/migrate.ts
```

This is **idempotent** — safe to re-run. Verified in Phase 8's final gate: a completely fresh database migrated cleanly to 46 tables with RLS enabled on all 46, and re-running against an already-migrated database produces no errors.

**Never** apply migrations by hand against Production outside this runner (per the locked `08_DEPLOYMENT_GUIDE.md` Section 4 — no direct out-of-band database changes).

---

## 6. Seed / Admin Setup

Seeding is **structural only** — it creates the 8 fixed Roles, the Permission catalog, and Role↔Permission grants. It does **not** create any School, Branch, or user data; those are created through the app itself (School Admin/Super Admin UI) or the smoke-test procedure below.

```bash
cd packages/database
export DATABASE_URL="<direct Postgres connection string>"
export SUPABASE_SERVICE_ROLE_KEY="<service role key>"
npx tsx src/seed/index.ts
```

Also idempotent — verified via repeated runs producing no duplicate rows or errors.

**Creating the first Super Admin** (there is no self-serve "become Super Admin" flow, by design):

1. Invite the person as a normal user through Supabase Auth (Dashboard → Authentication → Add User, or have them sign up if you enable that), noting their generated `auth.users.id`.
2. Insert their `user_account` row directly with `is_super_admin = true` and `school_id = NULL`:
   ```sql
   INSERT INTO user_account (id, school_id, branch_id, email, full_name, is_super_admin)
   VALUES ('<their auth.users.id>', NULL, NULL, '<email>', '<full name>', true);
   ```
   This is the **one** legitimate manual database step in the whole setup — every other user, from here on, is created through the app's own "Invite User" flow (Task 2.10), which calls Supabase Auth's real invite API.

---

## 7. Vercel Deployment Configuration

- **Framework Preset:** Next.js (auto-detected).
- **Root Directory:** set per-app if deploying `apps/admin-portal` as its own Vercel project (recommended for the MVP — the other portal apps are stubs and don't need deployment yet).
- **Build Command:** `npm run build` (runs the workspace-aware build via `npm run build --workspaces --if-present`, already wired in the root `package.json`).
- **Install Command:** `npm install` (npm workspaces monorepo — Vercel detects this automatically from the root `package-lock.json`).
- **Output:** Next.js default (`.next`), no custom output directory needed.
- **Environment Variables:** set all Section 3 variables in the Vercel Project Settings → Environment Variables, scoped to the correct environment (Production/Preview/Development) — do not reuse Preview values in Production.
- Connect the GitHub repository (DEC-013) directly; every push to the main branch triggers a Preview or Production deploy per your configured branch settings, consistent with the promotion path in the locked `08_DEPLOYMENT_GUIDE.md` Section 4.

**Production build/start commands** (for reference, or if running outside Vercel):

```bash
npm run build
npm run start --workspace=@school-os/admin-portal
```

---

## 8. Domain Configuration Requirements

1. Add your production domain in Vercel Project Settings → Domains.
2. Point your DNS (A/CNAME per Vercel's instructions) at Vercel.
3. Update `NEXT_PUBLIC_APP_URL` in Vercel's environment variables to match the final domain exactly (including `https://`).
4. Update the Supabase Auth Site URL and Redirect URLs (Section 4) to match — mismatched URLs here silently break invite/magic-link/password-reset redirects.
5. Vercel provisions the TLS certificate automatically once DNS propagates — no manual certificate management needed.

---

## 9. Smoke Test (performed during this audit)

All scenarios below were run against a real, freshly-migrated PostgreSQL database through the actual Service layer code (not mocked), per Task 2.10's MVP smoke test requirements. Full results are in the accompanying report. Summary:

- **Fresh install:** clean database → migrate → seed → 46 tables, 46/46 with RLS enabled, 8 roles seeded correctly (Phase 8 final gate). Confirmed idempotent on re-run.
- **Super Admin:** create School → Branch → Academic Session → Class → Section → Subject → Teacher → Student (full admission chain, auto-generated admission number) → Parent (linked to Student) — all 9 steps passed.
- **Role assignment:** Super Admin can assign any of the 8 roles (bug found and fixed during this audit — see Known Issues). School Admin correctly blocked from privilege escalation (assigning a higher-ranked role) and from self-elevation (modifying their own roles).
- **School Admin:** login/tenant-context resolution correct; sees data across their own School's Branches; **cannot** access a different School (verified via both the Service layer and raw RLS).
- **Branch Head:** login/tenant-context resolution correct (includes `branchId`); sees only their own Branch's data; **cannot** access a sibling Branch in the same School.
- **RLS enforced independently of application code:** verified via raw SQL with `SET ROLE authenticated` + a real user's JWT claim — School Admin's raw `SELECT * FROM school` returns only their own School; Super Admin's returns all Schools.

What was **not** tested in this sandbox (requires live infrastructure not available here): actual HTTP login through a browser, actual Supabase Auth email delivery (invite/magic-link/password-reset), actual Vercel deployment, actual mobile-device rendering. These should be manually verified once deployed to a real Staging environment before Production promotion.

---

## 10. Rollback Procedure

Consistent with the locked `08_DEPLOYMENT_GUIDE.md` Section 4's promotion-path discipline:

1. **Application rollback:** Vercel retains every deployment. Roll back instantly via Vercel Dashboard → Deployments → select the last known-good deployment → "Promote to Production." No rebuild needed — this is the fastest recovery path for a bad application-code release.
2. **Database rollback:** Drizzle-generated migrations are additive by convention in this codebase (no destructive migration has been written in Phase 1–2 — every schema change so far is an additive `CREATE TABLE`/`ALTER TABLE ADD COLUMN`/`ADD CONSTRAINT`). If a migration must be reverted:
   - Prefer **forward-fixing** (write a new migration that corrects the issue) over reverting, per the locked guide's "repeatable, never manually reconfigured" principle.
   - If a genuine revert is required, restore from the most recent verified backup (Supabase's Point-in-Time Recovery, per `08_DEPLOYMENT_GUIDE.md` Section 7) rather than hand-writing a down-migration — no down-migrations exist in this codebase yet.
3. **Never** roll back application code and database schema independently when they're coupled — always roll back the pair together to a previously-verified combination.

---

## 11. Known Issues (MVP)

**Fixed during Phase 7 hardening (not shipped as known issues):**

- **[SECURITY, MEDIUM-HIGH] File upload content spoofing:** `validateAvatarFile` (shared by all 6 upload paths — avatar, School/Branch logo, Student/Teacher/Parent photo) validated file type using only the client-supplied `Content-Type` header, never the actual file bytes. Fixed with magic-byte content inspection for JPEG/PNG/WebP; a file whose declared type doesn't match its real content is now rejected. Verified against both spoofed files and genuine images of all 3 formats.
- **[PERFORMANCE, LOW-MEDIUM] N+1 queries in batch validation:** `markAttendance` and `recordExamResults` validated each Student in a submitted batch with one query per entry. Fixed with a bulk `findStudentsByIds` fetch (one query per batch instead of one per entry). Bounded impact (a class-section roster, never unbounded), but a genuine, verified fix.
- `getAssignableRoles` incorrectly excluded `super_admin` from the roles a Super Admin could assign, even though the enforcement layer (`assignRoleToUser`) already permitted it. Fixed — the assignable-roles list and the actual enforcement now agree for Super Admin callers.

**Verified during Phase 7 hardening (no issue found, tested directly):**

- RLS enforces tenant isolation at the database layer independent of application code — confirmed via raw SQL with `SET ROLE authenticated` + `request.jwt.claim.sub`, not just through the Service layer.
- Payment immutability (no update/delete route exists) confirmed by direct route-directory inspection.
- Zero orphan records across every checked FK relationship (attendance, exam, payment, invoice, homework, notification).
- Cross-tenant IDOR, branch-scope-widening, privilege self-escalation, and outstanding-balance-exceeding payment attempts all correctly rejected under real (non-mocked) conditions.
- API responses use one consistent success/error envelope everywhere except the email-verification callback (a legitimate exception — it's reached by an email link, not `fetch()`, and correctly redirects instead of returning JSON).
- No sensitive data (passwords, tokens, secrets) found in any log statement.
- Full migration-from-zero (`DROP DATABASE` → `CREATE DATABASE` → migrate → seed) succeeds cleanly with no manual intervention.

**Remaining, non-blocking:**

- **Student Document / Parent-Student Relationship removal:** by design, there is no "remove" endpoint for a Parent-Student relationship (history is preserved per Task 2.9's business rule) or for a Student Document (Task 2.8 built list+add only). If a relationship or document is genuinely entered in error, it currently requires direct database correction. Not blocking for MVP launch; a soft-delete-based removal flow is a reasonable follow-up.
- **No self-serve Super Admin bootstrap:** the very first Super Admin must be created via one manual SQL insert (Section 6) — there is no UI path to create the first platform administrator, since every other admin action requires an existing Super Admin/School Admin to act. Documented, not a bug.
- **Portal apps are stubs:** `teacher-portal`, `parent-portal`, `student-portal` exist as scaffolding only. This is expected — every business module built only the admin-facing (School Admin/Branch Head/Super Admin) side, consistent with each task's explicit scope.
- **Monitoring vendor not selected (DEC-019, still OPEN):** `LOG_LEVEL`-based console logging is the only observability signal currently wired. Acceptable for MVP; a vendor decision is needed before meaningful production incident response tooling exists.
- **No malicious-content scanning on uploads:** `09_SECURITY_GUIDE.md` calls for every uploaded file to be scanned for known malicious content before being made retrievable. Content-type spoofing is now blocked (see above), but no antivirus/malware-scanning integration exists. No such scanning infrastructure exists in this codebase or its dependencies; adding one is a genuine new-infrastructure decision, not a Phase 7 hardening fix, and should go through the Decision Log before Production Release.
- **No read-replica / background-job-queue infrastructure:** documented in Phases 4 and 6 as deliberate MVP simplifications (synchronous notification dispatch, primary-DB reporting aggregation). Real load testing under genuine multi-tenant/multi-School concurrent usage has not been performed in this environment (no realistic multi-tenant load-generation tooling exists in this sandbox) — bundle size and query-shape checks were performed instead, and no N+1 or unbounded-query patterns were found beyond the one fixed above.

---

## 12. Known Local-Development Issue — Windows `lightningcss` / Tailwind Binary

**Confirmed root cause:** this codebase's `package-lock.json` has only ever been generated via `npm install` in a Linux environment. npm's lockfile format only fully resolves platform-specific optional dependencies (like `lightningcss-win32-x64-msvc`, `@tailwindcss/oxide-win32-x64-msvc`) for the platform that last ran `npm install` — the _package names_ for other platforms are listed, but their resolved download/integrity data is not. On a fresh Windows `npm install` against this lock file, this can surface as:

```
Error: Cannot find module '../lightningcss.win32-x64-msvc.node'
```

**Fix (Windows only, one-time):** delete `node_modules` and `package-lock.json`, clear npm's cache, then run `npm install` **directly on the Windows machine** — this regenerates a Windows-native lock file with the correct binaries resolved.

```powershell
cd School-OS
Remove-Item -Recurse -Force node_modules
Remove-Item -Force package-lock.json
npm cache clean --force
npm install
```

This is not a code defect — it's a lock-file platform-resolution characteristic. It does not affect Linux/macOS developers or the production build pipeline (Vercel resolves its own platform's binaries independently at build time).

---

## 13. Handover Checklist

- [ ] Production Supabase project created, Auth email provider configured, Storage bucket created (private)
- [ ] All required environment variables set in Vercel (Section 3), scoped correctly to Production
- [ ] `DATABASE_URL` for migrations uses the **direct** connection string, not the pooler
- [ ] Migrations applied to Production database (Section 5), verified via table count + RLS coverage query
- [ ] Seed applied to Production database (Section 6), verified via role count query
- [ ] First Super Admin created (Section 6's one manual step)
- [ ] Domain connected and TLS active (Section 8)
- [ ] Supabase Auth Site URL / Redirect URLs match the final production domain exactly
- [ ] Manual smoke test performed against the real deployed environment (login, create School end-to-end, invite a real user and confirm the email arrives) — the sandbox testing in Section 9 covered Service-layer logic only, not live infrastructure
- [ ] Rollback procedure (Section 10) reviewed by whoever holds deploy access
- [ ] Known Issues (Section 11) reviewed and accepted by the project owner

---

_This document was prepared as part of MVP Release Preparation following Phase 2 completion (commit `a650c15`). It documents the current, already-implemented system — no new features, schema changes, or architectural decisions were introduced in its preparation beyond the one bug fix noted in Section 11._
