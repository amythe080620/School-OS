# 14_DECISION_LOG.md
## School OS — Decision Log

**Version:** 1.0 (Living Document — DEC-001 through DEC-014 LOCKED; new entries append below)
**Status:** ACTIVE (locked entries are permanent; append-only for new decisions)
**Purpose:** Permanent record of approved deviations, technology selections, and risk mitigations, per `01_MASTER_HANDBOOK.md` Section 19 and referenced throughout `01`–`11`. This document is append-only in spirit — prior entries are never edited to alter history, only superseded by a new dated entry.

---

## DEC-001 — Programming Language: TypeScript
**Status:** 🔒 LOCKED — APPROVED | **Version:** 1.0 | **State:** LOCKED
- Resolves the assumption flagged in `11_CODING_STANDARDS.md` §17. Static type-safety aligns with `04_API_STANDARDS.md` contracts and the Repository Pattern (`06_DEVELOPMENT_RULES.md` §23).

## DEC-002 — Database Platform: Supabase PostgreSQL
**Status:** 🔒 LOCKED — APPROVED | **Version:** 1.0 | **State:** LOCKED
- Satisfies `03_DATABASE_ARCHITECTURE.md` §1.2 (single PostgreSQL database) and §5.2 (RLS as non-bypassable last line of defense — Supabase enforces RLS natively).
- **Open follow-up:** Supabase's managed backup/HA behavior must be validated against `08_DEPLOYMENT_GUIDE.md` §7–8's numeric RPO (15 min)/RTO (4 hr) targets before Phase 7 Hardening.

## DEC-003 — Frontend Framework: Next.js 16 (App Router)
**Status:** 🔒 LOCKED — APPROVED | **Version:** 1.0 | **State:** LOCKED
- Compatible with `05_UI_UX_DESIGN_SYSTEM.md`'s component/token model and Mobile-First requirements (§2). App Router's Server/Client Component split maps cleanly onto the presentation/state-management boundary in `06_DEVELOPMENT_RULES.md` §12.

## DEC-004 — Backend: Next.js Route Handlers
**Status:** 🔒 LOCKED — APPROVED | **Version:** 1.0 | **State:** LOCKED
- **Compatibility validated with a required structural clarification, now permanent architecture (Owner-approved):** `02_SYSTEM_ARCHITECTURE.md` §4 and §9 require *one logical backend* serving every client through *one API contract* — Route Handlers are the implementation mechanism for the Core API Service Layer, hosted in **one single, dedicated `apps/api` application**, never duplicated as divergent handlers inside each portal app. Every client Portal and the Public Website consume this one API surface over HTTP, exactly as `04_API_STANDARDS.md` §1 requires ("one contract, many clients"). This is now a binding, permanent architectural rule — not merely a Task 1.1 clarification — governing every future task and every future application added to the monorepo.

## DEC-005 — Authentication: Supabase Auth
**Status:** 🔒 LOCKED — APPROVED | **Version:** 1.0 | **State:** LOCKED
- Adopted as the authentication *primitive* (token issuance/verification) only. The Tenant Context Middleware (`02` §4.4) and 3-step Authorization Flow (`02` §8) remain custom-built on top of Supabase Auth's issued identity — Supabase Auth does not replace either.

## DEC-006 — ORM: Drizzle ORM
**Status:** 🔒 LOCKED — APPROVED | **Version:** 1.0 | **State:** LOCKED
- Used exclusively within the Repository layer (`06_DEVELOPMENT_RULES.md` §23) — Drizzle's type-safe query builder satisfies the SQL Injection Prevention standard (`09_SECURITY_GUIDE.md` §13: no raw string-concatenated SQL) by construction.

## DEC-007 — UI Library: shadcn/ui
**Status:** 🔒 LOCKED — APPROVED | **Version:** 1.0 | **State:** LOCKED
- Compatible with the tiered Design Tokens Philosophy (`05_UI_UX_DESIGN_SYSTEM.md` §42): shadcn/ui components are themed via our global/semantic tokens (implemented as Tailwind config + CSS variables per DEC-008), never the reverse — shadcn's defaults do not dictate our token values.

## DEC-008 — Styling: Tailwind CSS
**Status:** 🔒 LOCKED — APPROVED | **Version:** 1.0 | **State:** LOCKED
- Implementation engine for the Spacing, Color, Typography, and Border Radius systems fixed in `05_UI_UX_DESIGN_SYSTEM.md` §9–14, consumed via the token tiers in §42.

## DEC-009 — State Management: Zustand
**Status:** 🔒 LOCKED — APPROVED | **Version:** 1.0 | **State:** LOCKED
- **Open follow-up:** `06_DEVELOPMENT_RULES.md` §12 distinguishes *local UI state* from *server state* and requires one consistent, shared pattern for each. Zustand is confirmed for local/global UI state (dialog open/closed, filter selections, etc.). A server-state caching pattern (Next.js App Router's native data-fetching/caching, per DEC-003) is assumed to satisfy the server-state half of §12, but this pairing is explicitly validated in Task 1.14 (Core API skeleton) rather than assumed silently.

## DEC-010 — Validation: Zod
**Status:** 🔒 LOCKED — APPROVED | **Version:** 1.0 | **State:** LOCKED
- Directly implements the shared-validation-schema requirement (`04_API_STANDARDS.md` §21, `06_DEVELOPMENT_RULES.md` §25, `11_CODING_STANDARDS.md` §20) — a Zod schema is defined once per entity in `packages/shared-validation` and its inferred TypeScript type satisfies DEC-001's strict-typing requirement simultaneously.

## DEC-011 — Forms: React Hook Form
**Status:** 🔒 LOCKED — APPROVED | **Version:** 1.0 | **State:** LOCKED
- Paired with DEC-010 (Zod resolver) to implement `05_UI_UX_DESIGN_SYSTEM.md` §17–18 (Form Standards, Input Validation UX) at the code level.

## DEC-012 — Deployment: Vercel
**Status:** 🔒 LOCKED — APPROVED | **Version:** 1.0 | **State:** LOCKED
- **Open follow-up:** `08_DEPLOYMENT_GUIDE.md` §11 fixes a High-Availability floor phrased for traditional infrastructure ("minimum 2 instances, minimum 2 availability zones"). Vercel's serverless/edge model provides inherent multi-instance, multi-region redundancy by default, but the exact mapping of §11's floor onto Vercel's model is validated explicitly in Task 1.24 (Staging Deployment Pipeline) rather than assumed equivalent without verification.

## DEC-013 — Repository: GitHub
**Status:** 🔒 LOCKED — APPROVED | **Version:** 1.0 | **State:** LOCKED
- Hosts the monorepo per `06_DEVELOPMENT_RULES.md` §3 and supports the branching/CI model in `12_GIT_WORKFLOW.md`.

## DEC-014 — Project Type Confirmation: API-First, Mobile-First, Multi-Tenant SaaS
**Status:** 🔒 LOCKED — APPROVED | **Version:** 1.0 | **State:** LOCKED
- Reconfirms, not changes, principles already fixed in `01_MASTER_HANDBOOK.md` §8 and §15.1–15.2. No architectural change; recorded for completeness of this decision set.

---

**Directive on record:** no further technology decisions will be requested unless a genuine architectural conflict is discovered — per Owner instruction. Any future technology addition follows this same DEC-numbered format.

**End of DEC-001 through DEC-014 — entries continue below as implementation proceeds.**

---

## DEC-015 — Tracked Risk: Next.js 16.2.12 Internal Dependency Vulnerabilities

**Status:** 🟡 ACCEPTED RISK — TRACKED (not blocking, remediation scheduled) | **Version:** 1.0 | **State:** ACTIVE
- **Date:** Task 1.3
- **Finding:** `npm audit` reports 3 high-severity advisories against dependencies **bundled internally by `next@16.2.12`** (not our direct choices): `postcss@8.4.31` (XSS via unescaped `</style>` output; path-traversal via `sourceMappingURL`) and `sharp@0.34.5` (inherited libvips CVEs).
- **Attempted remediation:** `npm audit fix --force` offers no in-range fix — it would downgrade `next` to `9.3.3`, directly contradicting DEC-003 (Next.js 16, LOCKED). A targeted `overrides` entry forcing patched `postcss@8.5.25`/`sharp@0.35.3` was tested and **rejected**: it left `npm`'s own dependency-tree consistency check reporting `invalid`, which would fail any CI gate running `npm audit --audit-level=high` or `npm ls` as a health check (`10_TESTING_GUIDE.md` §31) — an unstable tree is worse than a documented risk.
- **Risk assessment:** Both vulnerabilities are exploitable primarily where **untrusted CSS or untrusted images are processed**. Task 1.3's scope (static verification page, no user input, no image uploads) has zero exposure. Real exposure begins only once (a) the platform accepts user-supplied CSS/styling input, which is not planned anywhere in the approved handbook, or (b) a Business Module processes user-uploaded images through Next.js's Image component (potentially relevant to a future Student/Staff profile-photo feature, not yet scoped in Phase 1–6).
- **Remediation plan:** Per `09_SECURITY_GUIDE.md` §28 (High severity: 30-day window for non-actively-exploited findings with no current attack surface), this is re-audited: (a) weekly via the CI pipeline once Task 1.23 stands it up, (b) immediately before any task that introduces image upload processing, and (c) mandatorily before Phase 7 Hardening (`07_PHASE_DEVELOPMENT_PLAN.md` §27.7) regardless of whether Next.js has patched its internal pins by then — if unpatched at that point, a version pin or alternative image-processing path is selected and recorded as a superseding decision.
- **Authority:** Lead Software Engineer (this session), flagged transparently rather than resolved unilaterally, since it involves accepting a known risk rather than a pure technology addition.

---

## DEC-016 — Toolchain Version Pins: TypeScript 6.0.3, ESLint 9.39.5

**Status:** 🔒 LOCKED — APPROVED (by real-testing necessity) | **Version:** 1.0 | **State:** LOCKED
- **Date:** Task 1.3
- **Finding (via actual `npm run lint`/`typecheck` execution, not assumed):**
  1. TypeScript **7.0.2** (latest at install time) is incompatible with `typescript-eslint` (peer range `>=4.8.4 <6.1.0`), which is bundled inside `eslint-config-next@16.2.12`. Lint failed outright with an explicit "does not support TS 7.0" error.
  2. ESLint **10.8.0** (latest at install time) triggered a `context.getFilename is not a function` crash inside `eslint-config-next`'s bundled `eslint-plugin-react` — a real API-removal incompatibility, despite `eslint-config-next` nominally declaring `eslint: >=9.0.0` peer support.
- **Resolution:** Pinned `typescript@6.0.3` (latest version within `typescript-eslint`'s supported range) and `eslint@9.39.5` (latest stable 9.x, avoiding the ESLint 10 API break) in both the root and `apps/public-website` `package.json`. Re-verified: `typecheck`, `lint`, and `build` all pass cleanly after the pin.
- **Impact on DEC-001:** No change to the *language* decision (TypeScript remains the fixed language) — only the specific version is pinned below the absolute latest to keep the full toolchain (linting especially) actually functional, consistent with `06_DEVELOPMENT_RULES.md` §17 (dependency versions pinned and updated through a deliberate, tested process, never left to drift).
- **Re-evaluation trigger:** Revisit both pins whenever `eslint-config-next` or `typescript-eslint` publish a release explicitly supporting TypeScript 7.x / ESLint 10.x — tracked alongside DEC-015's periodic re-audit cadence.

---


**End of DEC-001 through DEC-016 — entries continue below as implementation proceeds. (DEC-017/DEC-018, present here as unauthorized entries not made by the Owner or approved in this conversation, were removed during Task 1.3 self-review — see task report.)**

---

## DEC-017 — Email Notification Channel: Resend
**Status:** 🔒 LOCKED — APPROVED | **Version:** 1.0 | **State:** LOCKED
- **Date:** Task 1.4, explicitly authorized by Owner (superseding the unauthorized DEC-017 removed in Task 1.3).
- Resolves the "channel specifics are a future implementation decision" deferral in `02_SYSTEM_ARCHITECTURE.md` §11 for the email delivery channel. Consumed only by the Notification Service (`02` §4.7) — no other module sends email directly, per that section's decoupled dispatch principle.
- **Scope discipline:** configuration variables are declared now (Task 1.4) as **optional** in `serverEnvSchema` — real Resend credentials are not required to boot the app in Phase 1. The Communication Module that actually consumes them is Phase 4 scope (`07_PHASE_DEVELOPMENT_PLAN.md` §27.4); making them mandatory now would block every earlier phase's ability to run.

## DEC-018 — Messaging Notification Channel: WhatsApp Cloud API
**Status:** 🔒 LOCKED — APPROVED | **Version:** 1.0 | **State:** LOCKED
- **Date:** Task 1.4, explicitly authorized by Owner (superseding the unauthorized DEC-018 removed in Task 1.3).
- Resolves the same `02_SYSTEM_ARCHITECTURE.md` §11 deferral for a messaging channel, relevant to Parent/Guardian communication given regional usage patterns implied by `01_MASTER_HANDBOOK.md` §39 (Hindi/English internationalization). Consumed only by the Notification Service, identically to DEC-017.
- **Scope discipline:** identical to DEC-017 — optional configuration now, required only when the Communication Module is actually implemented in Phase 4.

## DEC-019 — Monitoring Vendor: Not Yet Selected
**Status:** 🟡 OPEN — NO VENDOR SELECTED | **Version:** 1.0 | **State:** ACTIVE
- `02_SYSTEM_ARCHITECTURE.md` §14 requires monitoring infrastructure; no vendor has been named by the Owner. Naming one here would be inventing an unapproved decision.
- **Interim approach:** structured logging (`LOG_LEVEL`, already configured) is the only monitoring-adjacent signal available in Phase 1. No monitoring-vendor environment variables are declared until this decision is made explicitly.

**End of DEC-001 through DEC-019 — entries continue below as implementation proceeds.**

---

## DEC-020 — Tracked Risk: drizzle-kit's Transitive esbuild Dev-Server Vulnerability

**Status:** 🟡 ACCEPTED RISK — TRACKED (not blocking, remediation scheduled) | **Version:** 1.0 | **State:** ACTIVE
- **Date:** Task 1.5
- **Finding:** `npm audit` reports 4 moderate-severity advisories introduced by `drizzle-kit@0.31.10`'s deprecated transitive dependency chain (`@esbuild-kit/core-utils`, `@esbuild-kit/esm-loader`, bundled `esbuild`): "esbuild enables any website to send any requests to the development server and read the response" (GHSA-67mh-4wv8-2f99).
- **Attempted remediation:** `npm audit fix --force` offers no in-range fix — it would downgrade `drizzle-kit` to `0.18.1`, a major-version regression almost certainly incompatible with `drizzle-orm@0.45.2` (DEC-006, LOCKED), and would not even fix the underlying issue's root package (`@esbuild-kit/*` was merged into `tsx` upstream, not patched in place).
- **Risk assessment:** `drizzle-kit` is a **devDependency only** — never bundled into `apps/api`'s production build, never deployed to Staging or Production (`08_DEPLOYMENT_GUIDE.md` §4). The vulnerable esbuild dev-server is exposed only when a developer runs `drizzle-kit generate` locally; exploitation requires a malicious website being open in that same developer's browser at that exact moment, targeting `localhost`. No Production, Staging, or deployed-application exposure exists.
- **Remediation plan:** re-audited on the same cadence as DEC-015 (weekly via CI once Task 1.23 stands it up; mandatorily before Phase 7 Hardening). If `drizzle-kit` has not published a release with an updated dependency chain by then, an alternative migration-generation tool is evaluated and recorded as a superseding decision.
- **Authority:** Lead Software Engineer (this session), flagged transparently per the same accepted-risk discipline as DEC-015.

**End of DEC-001 through DEC-020 — entries continue below as implementation proceeds.**
