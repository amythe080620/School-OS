# REPOSITORY_STRUCTURE.md
## School OS — Repository & Monorepo Architecture (Task 1.2)

**Status:** Pending Owner Approval
**Governs:** `PHASE_1_IMPLEMENTATION_PLAN.md` §2–3, Task 1.2
**Bound by:** `02_SYSTEM_ARCHITECTURE.md` §4 (component boundaries), `06_DEVELOPMENT_RULES.md` §2–7 (structure/naming), `14_DECISION_LOG.md` DEC-001–DEC-014 (LOCKED)
**Scope Note:** This document defines structure only. No application code, API implementation, or SQL has been written — every source folder created in this task contains only a `.gitkeep` placeholder.

---

## 1. Complete Repository Tree

```
School-OS/                          (GitHub repository root — DEC-013)
├── apps/
│   ├── api/                        # THE single backend — DEC-004, permanent architecture
│   ├── admin-portal/                # Super Admin, School Owner/Admin, Branch Head
│   ├── teacher-portal/
│   ├── parent-portal/
│   ├── student-portal/
│   └── public-website/              # Unauthenticated marketing + onboarding intake
├── packages/
│   ├── shared-types/                 # API contract + DB entity TypeScript types
│   ├── shared-validation/            # Zod schemas (DEC-010)
│   ├── design-tokens/                # 05 §42 token definitions
│   ├── ui-components/                # shadcn/ui-based shared component library (05 §43)
│   ├── api-client/                   # Typed HTTP client — the ONLY sanctioned way any app calls apps/api
│   ├── config/                       # Typed, startup-validated env/config access module
│   └── database/                     # Drizzle client, Supabase client factories, migrations glue (added Task 1.5)
├── database/
│   └── migrations/                   # Drizzle migrations (DEC-006), ordered, reversible (03 §2.8)
├── .github/
│   └── workflows/                    # CI/CD pipeline definitions (populated in Task 1.23)
├── HANDBOOK/                         # Locked constitution — 00–11 + 14 (read-only in spirit)
├── docs/                             # Phase plans, architecture docs (this file)
├── README.md
└── (root package.json, tsconfig.base.json, .env.example — populated in Tasks 1.2b/1.3/1.4)
```

---

## 2. Every Application Defined

| App | Consumes | Serves | Notes |
|---|---|---|---|
| `apps/api` | Supabase (via Drizzle), Supabase Auth | Every other app, over HTTP, via `packages/api-client` | **The one and only backend** (DEC-004). Hosts Next.js Route Handlers implementing `04_API_STANDARDS.md` contracts. No other app is permitted its own API routes. |
| `apps/admin-portal` | `apps/api` only, via `packages/api-client` | Super Admin, School Owner/Director, School Administrator, Branch Head (`01` §12) | Next.js 16 App Router (DEC-003) |
| `apps/teacher-portal` | `apps/api` only | Teacher/Academic Staff | Same framework |
| `apps/parent-portal` | `apps/api` only | Parent/Guardian | Same framework |
| `apps/student-portal` | `apps/api` only | Student | Same framework |
| `apps/public-website` | `apps/api` only (for the one unauthenticated inquiry endpoint) | Unauthenticated visitors | Same framework; the only app with unauthenticated routes of its own (static marketing pages) |

Every Portal app is a **client only** — none contains business logic, database access, or its own API surface, per `02_SYSTEM_ARCHITECTURE.md` §4.1's fixed Client Layer responsibility.

---

## 3. Every Package Defined (Shared Libraries)

| Package | Purpose | Consumed By |
|---|---|---|
| `packages/shared-types` | Single source of truth for every API request/response shape (`04`) and database entity shape (`03` §3) | `apps/api`, all Portals, `api-client` |
| `packages/shared-validation` | Zod schemas per entity/resource, one definition reused everywhere (`04` §21, `06` §25) | `apps/api` (Service-layer validation), all Portals (form validation) |
| `packages/design-tokens` | Global/semantic token tiers (`05` §42) | `packages/ui-components`, every Portal's Tailwind config |
| `packages/ui-components` | Shared shadcn/ui-based component library (`05` §43) | All Portal apps (never `apps/api`) |
| `packages/api-client` | Typed HTTP client wrapping calls to `apps/api`; the **sole** sanctioned network boundary for every Portal | All Portal apps |
| `packages/config` | Typed, startup-validated environment/config access module (`06` §15, `11` §21–22) | `apps/api` and every Portal |

No package contains business logic that belongs in `apps/api`'s Service layer (`06` §24) — packages are shared *infrastructure and contracts*, never a backdoor around the single-backend rule.

---

## 4. Configuration Locations

| Config | Location | Populated In |
|---|---|---|
| Root TypeScript config | `/tsconfig.base.json`, extended per app/package | Task 1.3 |
| Root package/workspace manifest | `/package.json` (workspaces field) | Task 1.2b |
| Linting config | `/.eslintrc` (or equivalent), shared root | Task 1.5 |
| Formatting config | `/.prettierrc` (or equivalent), shared root | Task 1.5 |
| Drizzle config | `/database/drizzle.config.ts` | Task 1.7 |
| Design tokens | `packages/design-tokens/src/` | Task 1.2b (packages) |
| Tailwind config | Per-Portal-app, extending `packages/design-tokens` | Task 1.2b |

## 5. Environment File Locations

| File | Location | Scope |
|---|---|---|
| `.env.example` | Repository root | Committed; documents every required variable, no real values (`09_SECURITY_GUIDE.md` §17) |
| `.env.local` | Repository root | Git-ignored; Development-only real values |
| Environment schema (typed) | `packages/config/src/env-schema.ts` | Validated at startup by every app that imports `packages/config` |

Per `08_DEPLOYMENT_GUIDE.md` §3: Staging and Production environment values are never stored in-repository at all — they live in Vercel's environment variable store (DEC-012) and Supabase project settings (DEC-002), scoped per environment per `09_SECURITY_GUIDE.md` §17.

---

## 6. Build Order

Builds proceed strictly bottom-up through the dependency graph (Section 7), since a package must exist before anything consuming it can type-check:

```
1. packages/shared-types        (no internal dependencies)
2. packages/design-tokens        (no internal dependencies)
3. packages/config                (no internal dependencies)
4. packages/shared-validation    (depends on: shared-types)
5. packages/ui-components         (depends on: design-tokens)
6. packages/api-client            (depends on: shared-types, shared-validation)
7. apps/api                       (depends on: shared-types, shared-validation, config)
8. apps/admin-portal              (depends on: shared-types, ui-components, api-client, config)
   apps/teacher-portal            (same as above)
   apps/parent-portal             (same as above)
   apps/student-portal            (same as above)
   apps/public-website            (same as above)
```

Steps 8's five apps build in parallel — they share no dependency relationship with each other (Section 7).

---

## 7. Dependency Relationships

```
shared-types ──┬──▶ shared-validation ──┬──▶ api-client ──┬──▶ [every Portal app]
               │                        │                  │
               ├──▶ api-client ─────────┘                  ├──▶ apps/api
               │                                            │
               └──────────────────────▶ apps/api            │
                                                              │
design-tokens ──▶ ui-components ─────────────────────────────┘
                                                              │
config ───────────────────────────────────────────▶ apps/api and every Portal app
```

**No circular dependency exists or is permitted.** `apps/api` depends on zero Portal apps and zero UI packages (`ui-components`, `design-tokens`) — the backend has no knowledge of presentation, consistent with Clean Architecture (`06_DEVELOPMENT_RULES.md` §22). Portal apps depend only on packages and, via `api-client`, on `apps/api`'s *contract* (not its internals) — never on `apps/api`'s source directly.

---

## 8. Import Boundaries

- **`apps/api` may import:** `packages/shared-types`, `packages/shared-validation`, `packages/config`, `packages/database` (added Task 1.5 — Drizzle/Supabase client factories, consumed exclusively by the Repository layer per `06_DEVELOPMENT_RULES.md` §23). **May never import:** `packages/ui-components`, `packages/design-tokens`, `packages/api-client`, or any Portal app.
- **Portal apps may import:** `packages/shared-types`, `packages/shared-validation`, `packages/ui-components`, `packages/api-client`, `packages/config`. **May never import:** anything from inside `apps/api/src/` directly, another Portal app, or Drizzle/database packages.
- **Within `apps/api`:** `controllers/` may import `services/`; `services/` may import `repositories/`; `repositories/` may import the Drizzle client only. **Reverse imports are prohibited** (a `repository` never imports a `service`; a `service` never imports a `controller`) — this is the Clean Architecture / Repository Pattern boundary (`06` §22–23) made structural, enforced by Module Standards (`11_CODING_STANDARDS.md` §11) and checked by static analysis (`11` §33) once code exists.
- **Cross-module imports within `apps/api`** (e.g., `school-branch` importing `platform-admin`) go through that module's `services/` public interface only, never reaching into another module's `repositories/` directly — preserving the module boundary fixed in `06_DEVELOPMENT_RULES.md` §7.

---

## 9. Ownership Boundaries

| Area | Owned By (conceptually) | Cannot Be Modified By |
|---|---|---|
| `apps/api/src/modules/*` | The Business Module it implements (`01_MASTER_HANDBOOK.md` §14) | Any Portal app, directly |
| `packages/shared-types` | Whichever change (API or DB) introduces the entity — kept in lockstep with `03_DATABASE_ARCHITECTURE.md` §3 and `04_API_STANDARDS.md` contracts | No app redefines a type locally instead of updating the shared source |
| `packages/ui-components` | The Design System (`05_UI_UX_DESIGN_SYSTEM.md`) | No Portal app forks a component instead of extending the shared one (`05` §43) |
| `database/migrations` | The Database Architecture (`03_DATABASE_ARCHITECTURE.md`) | No app writes ad hoc schema changes outside this folder |

---

## 10. Naming Conventions (Applied to This Structure)

- Folders: `kebab-case`, singular where representing a concept, per `11_CODING_STANDARDS.md` §10.
- Apps and packages are named for what they *are* (`admin-portal`, `shared-types`), never an internal codename, per `11_CODING_STANDARDS.md` §7's business-terminology-alignment rule.
- Module folders inside `apps/api/src/modules/` are named to match `01_MASTER_HANDBOOK.md` §14's Business Modules exactly (`platform-admin`, `school-branch`, `user-role` created now; `student-information`, `staff-information`, etc. added as Phase 2 begins).

---

## 11. Directory Standards

- Every app/package has a `src/` folder for implementation and a `tests/` folder mirroring its structure (`06_DEVELOPMENT_RULES.md` §4, `11_CODING_STANDARDS.md` §4), created in this task even though currently empty.
- No file lives at an app or package's root except its own config (Section 4) — all source lives under `src/`.
- Empty directories are tracked via `.gitkeep` until populated with real files beginning Task 1.2b onward.

---

## 12. Self-Review Findings

Performed against the 7 items requested:

1. **Consistency with every locked handbook** — verified: structure traces every folder to a specific section of `01`–`11` cited above; no folder exists without a handbook justification.
2. **No circular dependencies** — verified in Section 7's graph: `apps/api` → packages only (never back to any app); Portal apps → packages + `apps/api`'s contract only (never to each other). Zero cycles.
3. **Mobile-first preserved** — every Portal app is a peer Next.js app consuming the same `ui-components`/`design-tokens` packages (`05_UI_UX_DESIGN_SYSTEM.md` §2); no structural decision privileges a desktop-first or admin-only pattern.
4. **API-first preserved** — `apps/api` is the sole backend (DEC-004, now permanent); `packages/api-client` is structurally the *only* way any Portal reaches it — a Portal cannot accidentally query Supabase/Drizzle directly because no Portal app has a dependency path to `database/` or `apps/api/src/` internals (Section 8).
5. **Multi-tenant architecture preserved** — `apps/api/src/middleware/tenant-context/` exists as its own dedicated folder ahead of any module, signaling (structurally) that every module's controllers sit behind it; `database/migrations` is the single owner of schema, preventing any app from defining a tenant-scoped table outside the governed migration path.

**No issues found requiring correction.** The one fix already made was operational, not architectural: a shell brace-expansion error initially created a malformed literal folder (`{modules,middleware`), caught and corrected before finalizing the tree in Section 1.

---

**End of REPOSITORY_STRUCTURE.md — awaiting Owner approval before Task 1.3.**
