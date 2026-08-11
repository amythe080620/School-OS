# School OS — Production Handover Document

**Release:** MVP v1.0 (Phases 1–8 complete)
**Prepared:** Phase 8 — Final Production Release & Handover Preparation
**Companion documents:** `MVP_DEPLOYMENT_GUIDE.md` (deployment mechanics, env vars, Supabase/Vercel config), `PRODUCTION_SMOKE_TEST.md` (verification checklist), `HANDBOOK/` (locked architecture — not duplicated here).

---

## 1. System Overview

School OS is a multi-tenant School Management SaaS platform. One deployment serves many Schools (tenants); each School may have multiple Branches. Every piece of data is scoped to a School, and often further scoped to a Branch, enforced at two independent layers: application-level Service checks and PostgreSQL Row-Level Security (RLS) — confirmed in Phase 7 to hold even if application code were bypassed entirely.

**Stack:** Next.js (TypeScript, strict), Supabase (Auth + Postgres + Storage), Drizzle ORM, Vercel hosting.

## 2. Applications

| App                                                                | Purpose                                                                                                                               | Status                                        |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `apps/api`                                                         | The one backend — every Route Handler, Service, and Repository. No portal app talks to Postgres directly.                             | Complete                                      |
| `apps/admin-portal`                                                | The admin-facing UI (Super Admin / School Owner / School Administrator / Branch Head / Teacher, depending on permission). ~55 routes. | Complete                                      |
| `apps/public-website`                                              | Marketing/landing stub.                                                                                                               | Stub only                                     |
| `apps/teacher-portal`, `apps/parent-portal`, `apps/student-portal` | Self-service portals for those roles.                                                                                                 | **Stubs only** — not built. See Known Issues. |

## 3. User Roles

Eight fixed roles (not extensible via UI): `super_admin`, `school_owner`, `school_administrator`, `branch_head`, `teacher`, `non_teaching_staff`, `student`, `parent`. Only `super_admin`, `school_owner`, `school_administrator`, `branch_head`, and `teacher` have meaningful permission grants and a working login path today — `student`, `parent`, and `non_teaching_staff` exist in the role catalog but have no portal login built (Known Issues).

## 4. Login / Access Setup

Authentication is real Supabase Auth (email/password + magic link). There is **no self-serve "become Super Admin"** flow — see `MVP_DEPLOYMENT_GUIDE.md` Section 6 for the one legitimate manual database step required to create the very first Super Admin. Every subsequent user is created through the app's own "Invite User" flow, which calls Supabase Auth's real invite API — no other manual user-creation step should ever be needed.

## 5. School Setup

As Super Admin: **Schools** → New School → fill in name/slug → save. A School has no Branches, Classes, or Students until you create them.

## 6. Branch Setup

Under a School: **Branches** → New Branch. A School-wide resource (like a Fee Structure) can optionally be left un-scoped to any one Branch; most operational data (Students, Teachers, Attendance, etc.) requires a Branch.

## 7. Core Workflows

- **Academic setup chain:** School → Branch → Academic Session → Class → Section → Subject → Teacher → Student → Parent (linked via Guardian relationship).
- **Daily operations:** Attendance (per Section+Subject+Date), Homework (auto-creates a pending submission for every current Student in the Section), Exams (per Section+Subject, results recorded per Student).
- **Finance:** Fee Structure (with category line items) → assign to a Student → generate an Invoice → record Payments against it. Payments are **immutable** by design (row-level financial history) — a correction is a new, clearly-labeled reversing Payment, never an edit.
- **Communication:** Announcements (role-audience-scoped broadcast) and Notifications (event-triggered, e.g. a Student marked absent notifies School/Branch admin roles) — both reuse one Notification Service, no separate messaging system exists.
- **Reporting:** Management Dashboard plus 5 dedicated reports (Student, Attendance, Academic, Fee, Teacher), all server-side aggregated and Branch-scope-enforced.

## 8. Production Configuration

Full checklist (environment variables, Supabase project settings, Vercel project settings, domain/redirect configuration, Storage bucket) is in `MVP_DEPLOYMENT_GUIDE.md` Sections 3–8. Summary of what must exist before first deploy:

- [ ] Supabase production project created (Auth + Postgres + Storage all in the same project)
- [ ] Storage bucket created matching `SUPABASE_STORAGE_BUCKET_NAME`
- [ ] All required environment variables set in Vercel (see Section 3 of the deployment guide) — **never** commit real values; they live only in Supabase project settings and Vercel's env store
- [ ] `NEXT_PUBLIC_APP_URL` matches the real production domain (used in Auth redirect URLs)
- [ ] Supabase Auth redirect URLs allow-list includes the production domain

## 9. Database Migration

```bash
cd packages/database
export DATABASE_URL="<direct Postgres connection string>"
export SUPABASE_SERVICE_ROLE_KEY="<service role key>"
npx tsx src/migrate.ts
npx tsx src/seed/index.ts
```

Both are idempotent (verified via repeated runs in every phase's testing, and re-confirmed in Phase 8 via a from-zero clean-database run: 46 tables, 46/46 RLS, 8 roles / 76 permissions / 196 grants, every time). Migration must be run from a **direct** (non-pooled) Postgres connection; the app itself uses the pooled connection.

## 10. Backup / Restore — PITR NOT YET ENABLED (no production Supabase project exists yet)

Use Supabase's built-in Point-in-Time Recovery (PITR) — this **must be explicitly enabled** on the production project before go-live; it is not on by default and is not currently configured anywhere, since no production Supabase project has been created yet. No custom backup tooling exists in this codebase; none is needed given Supabase's managed backup capability, but PITR does not enable itself. Restore procedure is Supabase's standard PITR restore flow (Supabase Dashboard → Database → Backups).

## 11. Monitoring — PRODUCTION PREREQUISITE, DEC-019 UNRESOLVED

`LOG_LEVEL`-based console logging is the only observability signal currently wired (server-side `console.error` on every unexpected failure, never client-exposed — verified in Phase 7 that no sensitive data appears in any log statement). **No external monitoring/alerting vendor is integrated, and none should be added without an approved Decision Log entry** (DEC-019 is still OPEN — no vendor has been selected or approved). This is a **required production prerequisite, not a nice-to-have**: without it, a production incident has no automated detection or alerting path — someone would need to be actively watching console output. Resolve DEC-019 (select and approve a vendor) before this deployment is relied on for real incident response.

## 12. Rollback

See `MVP_DEPLOYMENT_GUIDE.md` Section 10 in full. Summary: application rollback is instant via Vercel's "Promote to Production" on any prior deployment; database changes in this codebase have been additive-only so far (no destructive migration exists), so forward-fixing is preferred over reverting; a genuine database revert should use Supabase PITR, not a hand-written down-migration (none exist).

## 13. Known Issues

See `MVP_DEPLOYMENT_GUIDE.md` Section 11 for the full, current list (fixed-during-hardening items, verified-clean items, and remaining non-blocking items). Highlights relevant to handover:

- **No Student/Parent/Non-Teaching-Staff portal login** — only the admin-facing side of every module was built. Building those portals is new-feature work, not a Phase 8 task.
- **No self-serve Super Admin bootstrap** — one manual SQL step, documented above and in the deployment guide.
- **No email/SMS/WhatsApp delivery channel** — Notifications and Announcements are real and functional, but in-app only.
- **No malicious-content/antivirus scanning on file uploads** — content-_type_ spoofing is blocked (Phase 7 fix), but no malware scanning integration exists.
- **No monitoring vendor selected** — console logging only.
- **No real multi-tenant load testing performed** — this sandbox has no load-generation tooling; query-shape and bundle-size checks were substituted (see Phase 7 report).

## 14. Support / Operations Checklist

- [ ] Confirm Supabase project's PITR is enabled before go-live
- [ ] Confirm the first Super Admin has been bootstrapped and can log in
- [ ] Run through `PRODUCTION_SMOKE_TEST.md` after the actual deployment
- [ ] Confirm `SUPABASE_SERVICE_ROLE_KEY` is set only in Vercel's server-side environment scope, never exposed to the client
- [ ] Rotate the Supabase database password if it was ever shared over an insecure channel during setup/testing (see prior session notes — a password was exposed in a debugging chat and should be rotated before go-live if not already done)
- [ ] Decide on and integrate a monitoring/alerting vendor before considering this a fully production-hardened deployment (DEC-019)
