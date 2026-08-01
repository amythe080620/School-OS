# PHASE_1_IMPLEMENTATION_PLAN.md
## School OS — Phase 1 Implementation Plan (Foundation & Platform Core)

**Status:** Pending Owner Approval
**Governs:** `07_PHASE_DEVELOPMENT_PLAN.md` §27.1 (Phase 1 — Foundation & Platform Core)
**Bound by:** `00`–`11` (locked), `12_GIT_WORKFLOW.md` (interim stub), `14_DECISION_LOG.md` (DEC-001, DEC-002)
**Workflow per task:** Review → Design → Implement → Local Testing → Bug Fix → Review → Approval → Git Commit → Next Task

---

## 1. Technology Stack Verification

| Layer | Selection | Verified Against | Decision (LOCKED) |
|---|---|---|---|
| Language | TypeScript (strict mode) | `11_CODING_STANDARDS.md` §17 | DEC-001 |
| Database | Supabase PostgreSQL | `03_DATABASE_ARCHITECTURE.md` §1.2, §5.2 | DEC-002 |
| Frontend | Next.js 16 (App Router) | `05_UI_UX_DESIGN_SYSTEM.md` §2, §43 | DEC-003 |
| Backend | Next.js Route Handlers, hosted as its own `apps/api` service | `02_SYSTEM_ARCHITECTURE.md` §4, §9 ("one contract, many clients") | DEC-004 |
| Auth primitive | Supabase Auth, wrapped by custom Tenant Context + Authorization Flow | `02_SYSTEM_ARCHITECTURE.md` §7–8 | DEC-005 |
| ORM | Drizzle ORM, used exclusively within the Repository layer | `06_DEVELOPMENT_RULES.md` §23; `09_SECURITY_GUIDE.md` §13 | DEC-006 |
| UI Library | shadcn/ui, themed via our design tokens | `05_UI_UX_DESIGN_SYSTEM.md` §42–43 | DEC-007 |
| Styling | Tailwind CSS | `05_UI_UX_DESIGN_SYSTEM.md` §9–14 | DEC-008 |
| State Management | Zustand (local/UI state) + Next.js native data-fetching (server state) | `06_DEVELOPMENT_RULES.md` §12 | DEC-009 |
| Validation | Zod, shared schemas with inferred types | `04_API_STANDARDS.md` §21; `11_CODING_STANDARDS.md` §20 | DEC-010 |
| Forms | React Hook Form + Zod resolver | `05_UI_UX_DESIGN_SYSTEM.md` §17–18 | DEC-011 |
| Deployment | Vercel | `08_DEPLOYMENT_GUIDE.md` §11 (HA floor mapping flagged as open follow-up) | DEC-012 |
| Repository Host | GitHub | `06_DEVELOPMENT_RULES.md` §3 | DEC-013 |
| Project Type | API-First, Mobile-First, Multi-Tenant SaaS | `01_MASTER_HANDBOOK.md` §8, §15.1–15.2 | DEC-014 |

All 14 decisions recorded and **LOCKED (Version 1.0)** in `14_DECISION_LOG.md`. No item contradicts any locked document. Two items carry an explicitly logged open follow-up (Supabase RPO/RTO mapping; Vercel's HA-floor mapping) — neither blocks Phase 1, both are scheduled for validation at the tasks noted in the decision log. **DEC-004's single-dedicated-`apps/api`-application rule is now permanent architecture**, binding on Task 1.2 and every subsequent task.

---

## 2. Repository Structure (Monorepo)

```
School-OS/
├── apps/
│   ├── admin-portal/        # Admin/Owner/Branch Head client
│   ├── teacher-portal/      # Teacher client
│   ├── parent-portal/       # Parent client
│   ├── student-portal/      # Student client
│   ├── public-website/      # Unauthenticated marketing + onboarding intake
│   └── api/                 # Core API Service Layer + Auth wrapper + Tenant Context Middleware
├── packages/
│   ├── shared-types/        # Entity + API contract types (04, 03 aligned)
│   ├── shared-validation/   # Validation schemas (04 §21, 06 §25)
│   ├── design-tokens/       # 05 §41 tokens
│   ├── ui-components/       # 05 §43 shared component library
│   └── config/              # Typed configuration access module (11 §21)
├── database/
│   └── migrations/          # Ordered, reversible SQL migrations (03 §2.8)
├── HANDBOOK/                # Locked constitution (00–11, 14 living)
└── docs/                    # This plan + future phase plans
```

This mirrors `02_SYSTEM_ARCHITECTURE.md` §4's component boundaries and `06_DEVELOPMENT_RULES.md` §2/§7 exactly — one folder per architectural component, no blending.

---

## 3. Folder Structure Standard (within `apps/api`)

```
apps/api/
├── src/
│   ├── modules/              # One folder per Business Module (01 §14)
│   │   ├── platform-admin/
│   │   ├── school-branch/
│   │   └── user-role/
│   │       ├── controllers/  # API surface only (11 §13)
│   │       ├── services/     # Business logic (06 §24)
│   │       ├── repositories/ # Data access only (06 §23)
│   │       └── types/
│   ├── middleware/
│   │   ├── auth/              # Task 1.15
│   │   └── tenant-context/    # Task 1.16
│   └── shared/
└── tests/                     # Mirrors src/ structure (11 §4)
```

---

## 4. Environment Configuration

Per `06_DEVELOPMENT_RULES.md` §16 and `11_CODING_STANDARDS.md` §22: a single, version-controlled environment-variable schema (Task 1.4) validated at startup. Three environments (`08_DEPLOYMENT_GUIDE.md` §3): Development (local), Staging (Supabase project #1), Production (Supabase project #2, not provisioned in Phase 1).

## 5. Supabase Project Setup

- One Supabase project for Development/Staging combined at Phase 1 scale (acceptable per `08_DEPLOYMENT_GUIDE.md` §3's environment-separation principle, revisited before Phase 8), one reserved for Production.
- RLS enabled globally at project level from the first migration — no tenant-owned table is ever created without RLS active in the same migration (`03` §5.2, non-negotiable).

## 6. PostgreSQL Configuration

- UUID extension enabled (`03_DATABASE_ARCHITECTURE.md` §2.4).
- Every migration follows `03` §2.1–2.8 standards: snake_case naming, UUID PKs, FK constraints on every relationship, timestamp/soft-delete/audit fields on every business table.

## 7. Authentication Strategy

Supabase Auth issues the underlying signed token; our Core API wraps it to enforce the exact flow in `02_SYSTEM_ARCHITECTURE.md` §7: verify signature → resolve tenant context (`02` §4.4) → this is where our custom layer begins, since Supabase has no native concept of School/Branch tenancy. Token expiry (15 min) and refresh rotation (30 days, rotate-on-use) per `09_SECURITY_GUIDE.md` §8 are configured in Supabase Auth settings (Task 1.15).

## 8. Role & Permission Strategy

The 8 fixed Roles (`01_MASTER_HANDBOOK.md` §12) and Permission model (`03_DATABASE_ARCHITECTURE.md` §3.3 Cluster B) are implemented exactly as specified — no Role is added or renamed. Super Admin is seeded manually (Task 1.19), never self-registered.

## 9. Login Flow

Client submits credentials → Supabase Auth verifies → our API middleware resolves tenant + role from `user_account`/`user_role` tables → issues our own session response per `04_API_STANDARDS.md` §8 envelope (never Supabase's raw response shape, preserving API contract consistency across all clients per `04` §1).

## 10. Session Management

Per `09_SECURITY_GUIDE.md` §7: stateless where possible; refresh-token revocability implemented via a `revoked_at` check against Supabase's refresh token family, exposed through our own force-logout endpoint (not Phase 1 scope beyond the schema supporting it).

## 11. Dashboard Scope (Phase 1)

Minimal: Super Admin dashboard (School list, onboarding queue) and School Owner dashboard (Branch list, User list) only — per `07_PHASE_DEVELOPMENT_PLAN.md` §27.1 scope; Reporting & Analytics dashboards are Phase 6.

## 12. Local Development Setup

Task 1.1–1.7 collectively produce: cloned repo → `npm install` at root (workspaces) → local `.env` populated from schema (Task 1.4) → Supabase local CLI or Dev-project connection → `npm run dev` starts API + one portal.

## 13. Testing Strategy (Phase 1)

Per `10_TESTING_GUIDE.md`: every task includes Unit (§4) and, where it touches the database, Integration testing (§5) with explicit Multi-Tenant Isolation Testing (§19) for every School/Branch/User-touching endpoint — this is non-negotiable starting with Task 1.8.

## 14. Deployment Strategy (Phase 1)

Tasks 1.23–1.24 stand up the CI pipeline and Staging promotion path per `08_DEPLOYMENT_GUIDE.md` §4–5. No Production deployment occurs in Phase 1 (per `07_PHASE_DEVELOPMENT_PLAN.md`'s phase sequencing, Production readiness is Phase 8).

## 15. Risks

| Risk | Mitigation |
|---|---|
| Supabase's managed backup/RLS behavior may not exactly match `08`'s RPO/RTO targets | Validated explicitly before Phase 7 (logged in DEC-002) |
| Framework choice (Task 1.1) blocks all subsequent tasks | Scheduled first, small, single-decision task |
| Solo-execution review loop (no second human reviewer) | Owner Approval Checkpoint substitutes for peer review per task, as you've structured the workflow |

## 16. Deliverables

Working Development-environment deployment where: a Super Admin can onboard a School, create Branches, and manage Users/Roles, with tenant isolation adversarially verified — matching `07_PHASE_DEVELOPMENT_PLAN.md` §27.1's Acceptance Criteria exactly.

## 17. Acceptance Criteria (Phase 1 Exit)

Identical to `07_PHASE_DEVELOPMENT_PLAN.md` §27.1 — reproduced here as the binding gate: Admission-to-School-onboarding flow works end-to-end within tenant scope; Branch creation and User/Role invite work; tenant isolation holds under adversarial testing; Public Website inquiry-to-School conversion works.

---

## 18. Phase 1 Task Breakdown


Each task is scoped to be completable in under one hour, per your instruction. Tasks are sequential unless noted.

---

### Task 1.1 — Select and Record Framework Choices ✅ COMPLETE
- **Objective:** Lock the specific backend runtime and frontend framework (only the *language* is fixed by DEC-001; the framework is not).
- **Files:** `14_DECISION_LOG.md` (DEC-001 through DEC-014 recorded)
- **Dependencies:** None
- **Expected Output:** A recorded decision naming the backend runtime/framework and frontend framework, justified against `02_SYSTEM_ARCHITECTURE.md` §4's stateless-service requirement and `05_UI_UX_DESIGN_SYSTEM.md`'s component/token model.
- **Actual Output:** Owner supplied and approved the complete 14-decision technology stack (Next.js 16 App Router / Route Handlers, Supabase, Drizzle, shadcn/ui, Tailwind, Zustand, Zod, React Hook Form, Vercel, GitHub). All 14 recorded in `14_DECISION_LOG.md` with individual compatibility validation against the locked handbooks.
- **Testing Method:** N/A (documentation/decision task) — substituted with a compatibility-validation pass: each of the 14 decisions checked against its relevant locked document(s); zero contradictions found; two non-blocking open follow-ups logged (DEC-002 Supabase RPO/RTO mapping; DEC-012 Vercel HA-floor mapping).
- **Approval Checklist:** ✅ Choices don't contradict any locked document · ✅ Recorded in decision log · ✅ DEC-004's structural clarification (Route Handlers = one dedicated `apps/api` service, not per-portal duplication) made explicit to protect `04_API_STANDARDS.md` §1's "one contract, many clients" principle · ⏳ Owner sign-off on this completion (pending your review below).

### Task 1.2 — Initialize Monorepo Workspace
- **Objective:** Create the root monorepo with workspace tooling per Section 2's structure.
- **Files:** root `package.json`, workspace config, `apps/`, `packages/`, `database/` folder skeletons
- **Dependencies:** Task 1.1
- **Expected Output:** `npm install` succeeds at root with zero apps/packages populated yet.
- **Testing Method:** Local: workspace resolves; CI: install step passes.
- **Approval Checklist:** Structure matches Section 2 exactly; no extraneous top-level folders.

### Task 1.3 — Configure Shared TypeScript Config
- **Objective:** One root `tsconfig.json` with strict mode enabled, extended by every app/package.
- **Files:** `tsconfig.base.json`, per-package `tsconfig.json` extending it
- **Dependencies:** Task 1.2
- **Expected Output:** Strict-mode TypeScript compiles across all workspaces with zero errors on an empty scaffold.
- **Testing Method:** `tsc --noEmit` passes at root.
- **Approval Checklist:** Strict mode confirmed on (`11_CODING_STANDARDS.md` §17); no per-package strict-mode opt-outs.

### Task 1.4 — Environment Variable Schema
- **Objective:** Central, typed, startup-validated environment schema (`11` §22, `06` §16).
- **Files:** `packages/config/src/env-schema.ts`, `.env.example`
- **Dependencies:** Task 1.3
- **Expected Output:** App fails fast with a clear error if a required variable is missing/malformed.
- **Testing Method:** Unit test: missing var throws; valid var set passes.
- **Approval Checklist:** No secret committed in `.env.example`; schema covers Supabase URL/keys.

### Task 1.5 — Linting & Formatting Configuration
- **Objective:** Shared linter + formatter config applied platform-wide (`11` §34).
- **Files:** root lint config, formatter config, CI-ready scripts
- **Dependencies:** Task 1.3
- **Expected Output:** `npm run lint` and `npm run format:check` succeed on empty scaffold.
- **Testing Method:** Run against a deliberately mis-formatted test file; confirm it's caught.
- **Approval Checklist:** Rules tied to binding standards (naming, unused code) are build-blocking, not warnings.

### Task 1.6 — Supabase Project Provisioning (Dev/Staging)
- **Objective:** Provision the Supabase project per Section 5.
- **Files:** none (external provisioning); connection details into `.env` schema
- **Dependencies:** Task 1.4
- **Expected Output:** API keys retrievable; RLS confirmed enabled at project level.
- **Testing Method:** Manual verification: connect via CLI, confirm empty schema, confirm RLS default-on.
- **Approval Checklist:** No Production project touched; credentials never committed.

### Task 1.7 — Migration Tooling Setup
- **Objective:** Ordered, reversible migration runner (`03` §2.8) wired to Supabase.
- **Files:** `database/migrations/`, migration runner config
- **Dependencies:** Task 1.6
- **Expected Output:** `npm run migrate:up` / `migrate:down` work against an empty database.
- **Testing Method:** Apply a trivial no-op migration up and down; confirm reversibility.
- **Approval Checklist:** Every future migration must have a working `down` — enforced by this tooling's convention.

### Task 1.8 — Migration: `platform_settings` + `school` (Cluster A)
- **Objective:** First real schema per `03_DATABASE_ARCHITECTURE.md` §3.2.
- **Files:** `database/migrations/0001_platform_school.sql` (+ down)
- **Dependencies:** Task 1.7
- **Expected Output:** Tables exist with UUID PK, audit fields, soft-delete flag; RLS enabled (School: tenant-scoped; Platform Settings: Super-Admin-only policy).
- **Testing Method:** Integration test: insert two Schools, confirm no cross-row leakage under a School-scoped connection role.
- **Approval Checklist:** RLS present from this migration, not deferred (`03` §5.2 non-negotiable).

### Task 1.9 — Migration: `branch` + `school_settings`
- **Objective:** Complete Cluster A per `03` §3.2.
- **Files:** `database/migrations/0002_branch_settings.sql` (+ down)
- **Dependencies:** Task 1.8
- **Expected Output:** Branch FK's to School; RLS scopes Branch to its parent School.
- **Testing Method:** Integration test: Branch of School A invisible under School B's context.
- **Approval Checklist:** Two-level ownership model (`03` §1.4) exactly reflected — no third level introduced.

### Task 1.10 — Migration: `user_account`, `role`, `permission`, `user_role`, `role_permission` (Cluster B)
- **Objective:** Identity & Access schema per `03` §3.3.
- **Files:** `database/migrations/0003_identity_access.sql` (+ down)
- **Dependencies:** Task 1.9
- **Expected Output:** 8 fixed Roles seeded (`01` §12); Permission table seeded with platform-defined baseline set.
- **Testing Method:** Integration test: a User's effective permissions resolve correctly through Role → Permission join.
- **Approval Checklist:** Roles match `01_MASTER_HANDBOOK.md` §12 exactly — no extra/renamed role.

### Task 1.11 — Tenant Context Resolution Middleware
- **Objective:** Implement `02_SYSTEM_ARCHITECTURE.md` §4.4 — resolve School/Branch from authenticated identity on every request.
- **Files:** `apps/api/src/middleware/tenant-context/`
- **Dependencies:** Task 1.10
- **Expected Output:** Middleware attaches `{ schoolId, branchId? }` to request context; rejects requests with no resolvable tenant.
- **Testing Method:** Unit test: valid token → context attached; invalid/missing tenant → request rejected before reaching a handler.
- **Approval Checklist:** No code path bypasses this middleware for any authenticated route (`03` §1.3 layered enforcement).

### Task 1.12 — Auth Middleware (Supabase Token Verification)
- **Objective:** Implement `02` §7 — verify Supabase-issued token signature before Tenant Context resolution.
- **Files:** `apps/api/src/middleware/auth/`
- **Dependencies:** Task 1.6
- **Expected Output:** Valid token passes through; expired/invalid token returns standard `401` (`04_API_STANDARDS.md` §9).
- **Testing Method:** Unit test with a deliberately expired token; confirm uniform rejection (no account-enumeration leakage per `09_SECURITY_GUIDE.md` §3).
- **Approval Checklist:** Ordering enforced: Auth → Tenant Context (`02` §6), never reversed.

### Task 1.13 — Authorization Middleware (Role/Permission/Tenant-Match)
- **Objective:** Implement the 3-step flow fixed in `02` §8.
- **Files:** `apps/api/src/middleware/authorization/`
- **Dependencies:** Tasks 1.11, 1.12
- **Expected Output:** A request failing any of the 3 checks receives the uniform denial response (`04` §9, `09` §4).
- **Testing Method:** 3 negative unit tests, one per check; 1 positive full-pass test.
- **Approval Checklist:** Denial response identical across all 3 failure modes (non-disclosure principle, `09` §5.4).

### Task 1.14 — Core API Skeleton + Health Endpoint
- **Objective:** Stand up the API service shell with a single unauthenticated `/health` endpoint.
- **Files:** `apps/api/src/index.ts`, health route
- **Dependencies:** Task 1.3
- **Expected Output:** API boots locally, `/health` returns `200`.
- **Testing Method:** Smoke test (`10` §23).
- **Approval Checklist:** No business logic present yet — purely a boot/health check.

### Task 1.15 — Login Endpoint
- **Objective:** Implement `POST /v1/auth/login` per Section 9's Login Flow.
- **Files:** `apps/api/src/modules/auth/`
- **Dependencies:** Tasks 1.12, 1.14
- **Expected Output:** Valid credentials → our standard success envelope with identity + refresh token; invalid → uniform error.
- **Testing Method:** API test per `10_TESTING_GUIDE.md` §6 (contract, auth negative cases).
- **Approval Checklist:** Response shape matches `04_API_STANDARDS.md` §8 exactly, not Supabase's native shape.

### Task 1.16 — Refresh Token Endpoint
- **Objective:** Implement `POST /v1/auth/refresh` with rotation per `09_SECURITY_GUIDE.md` §8.
- **Files:** `apps/api/src/modules/auth/refresh.*`
- **Dependencies:** Task 1.15
- **Expected Output:** Used token rotates; reused (already-rotated) token triggers family revocation.
- **Testing Method:** Integration test simulating reuse; confirm revocation + monitoring alert stub fires.
- **Approval Checklist:** Reuse-detection behavior matches `09` §8 exactly.

### Task 1.17 — Platform Administration: Create School Endpoint
- **Objective:** `POST /v1/schools` (Super Admin only) per `03` Cluster A.
- **Files:** `apps/api/src/modules/platform-admin/`
- **Dependencies:** Tasks 1.8, 1.13
- **Expected Output:** School created with School Settings row; non-Super-Admin caller rejected.
- **Testing Method:** API + Multi-Tenant Isolation test (`10` §19) — new School has zero visibility into any other School's data immediately after creation.
- **Approval Checklist:** Authorization check verified negative-case first.

### Task 1.18 — School & Branch Management: Create Branch Endpoint
- **Objective:** `POST /v1/branches` (School Owner/Admin) per `03` Cluster A.
- **Files:** `apps/api/src/modules/school-branch/`
- **Dependencies:** Tasks 1.9, 1.17
- **Expected Output:** Branch created under caller's own School only.
- **Testing Method:** Isolation test: attempt to create a Branch under a different School's ID → rejected.
- **Approval Checklist:** Tenant-match check (`02` §8 step 3) explicitly exercised in test.

### Task 1.19 — User & Role Management: Invite User Endpoint
- **Objective:** `POST /v1/users` with Role assignment per `03` Cluster B; also seeds the first Super Admin manually (Section 8).
- **Files:** `apps/api/src/modules/user-role/`
- **Dependencies:** Tasks 1.10, 1.18
- **Expected Output:** User created, linked to School (+Branch where applicable), Role assigned from the fixed 8.
- **Testing Method:** API test; negative test for attempting to assign a non-existent/invalid Role.
- **Approval Checklist:** Roles-vs-Permissions distinction (`01` §12) respected — no ad hoc permission grant outside Role.

### Task 1.20 — Public Website: Onboarding Inquiry Endpoint
- **Objective:** `POST /v1/public/inquiries` (unauthenticated) per `03` §3.9, `02` §4.1.
- **Files:** `apps/api/src/modules/platform-admin/inquiries.*`
- **Dependencies:** Task 1.14
- **Expected Output:** Inquiry stored as Platform-owned; visible to Super Admin for review/conversion.
- **Testing Method:** API test confirming this is the *only* unauthenticated write path in the system.
- **Approval Checklist:** Explicitly, individually designated public per `04_API_STANDARDS.md` §14 — not an oversight.

### Task 1.21 — Super Admin Dashboard (Minimal Web UI)
- **Objective:** School list + onboarding-inquiry queue screen per Section 11 scope.
- **Files:** `apps/admin-portal/`
- **Dependencies:** Tasks 1.17, 1.20
- **Expected Output:** Renders School list (Table pattern, `05` §19) and Inquiry queue at Compact tier first.
- **Testing Method:** UI test (`10` §7) — Loading/Empty/Error states present.
- **Approval Checklist:** No data rendered the caller isn't authorized to see.

### Task 1.22 — School Owner Dashboard (Minimal Web UI)
- **Objective:** Branch list + User list screen.
- **Files:** `apps/admin-portal/` (School-Owner-scoped views)
- **Dependencies:** Tasks 1.18, 1.19, 1.21
- **Expected Output:** Renders own School's Branches/Users only.
- **Testing Method:** UI + isolation test combined.
- **Approval Checklist:** Cross-Branch visibility rule (`03` §5.4) correctly applied for School-level role.

### Task 1.23 — CI Pipeline (Lint, Typecheck, Unit, Integration)
- **Objective:** Wire Tasks 1.3/1.5's checks plus all unit/integration tests into CI per `08_DEPLOYMENT_GUIDE.md` §5.
- **Files:** CI pipeline config
- **Dependencies:** Task 1.20 (needs code to run against)
- **Expected Output:** Every push triggers lint → typecheck → unit → integration, blocking on failure.
- **Testing Method:** Deliberately break a test; confirm pipeline fails and blocks.
- **Approval Checklist:** No stage skippable; matches `10_TESTING_GUIDE.md` §31.

### Task 1.24 — Staging Deployment Pipeline
- **Objective:** Automated promotion to Staging on passed CI, per `08` §4.
- **Files:** Deployment pipeline config
- **Dependencies:** Task 1.23
- **Expected Output:** Successful CI run auto-deploys to Staging; Smoke Test (`10` §23) runs immediately after.
- **Testing Method:** End-to-end: push → CI → deploy → smoke test, observed green.
- **Approval Checklist:** Rollback path (`08` §10) verified before this task closes, even though nothing critical is live yet.

### Task 1.25 — Phase 1 Regression & Multi-Tenant Isolation Suite Consolidation
- **Objective:** Assemble all Phase 1 tests into the permanent regression suite (`10_TESTING_GUIDE.md` §9), with Section 19 isolation tests run explicitly adversarially across every endpoint built.
- **Files:** `apps/api/tests/regression/`
- **Dependencies:** All prior tasks
- **Expected Output:** Full green suite; documented adversarial isolation attempt against every tenant-owned endpoint, all failing as expected (i.e., access correctly denied).
- **Testing Method:** This task *is* the testing method — full suite execution.
- **Approval Checklist:** This is the Phase 1 Exit Criteria (Section 17) gate — Owner Approval here authorizes Phase 1 Review Gate per `07_PHASE_DEVELOPMENT_PLAN.md` §9.

---

**End of PHASE_1_IMPLEMENTATION_PLAN.md — awaiting Owner approval before Task 1.1 begins.**
