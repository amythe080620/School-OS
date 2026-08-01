# 06_DEVELOPMENT_RULES.md
## School OS — Development Rules

**Document Status:** 🔒 LOCKED — Approved & Ratified as Permanent Project Constitution (Phase 0) — Revision 2 (Post Enterprise Self-Review). No further modification without explicit owner-approved revision request.
**Version:** 1.0
**Status:** LOCKED
**Architecture State:** APPROVED
**Document Owner:** Chief Enterprise Software Architect
**Authority:** This document implements `01_MASTER_HANDBOOK.md` (LOCKED), `02_SYSTEM_ARCHITECTURE.md` (LOCKED), `03_DATABASE_ARCHITECTURE.md` (LOCKED), `04_API_STANDARDS.md` (LOCKED), and `05_UI_UX_DESIGN_SYSTEM.md` (LOCKED). Where any apparent conflict exists, those documents take precedence and this document must be corrected to match them.
**Scope Note:** This document defines engineering **standards, philosophy, workflow, and quality rules only**. It contains **no source code, no SQL, no API implementations, and no literal folder trees** beyond conceptual, illustrative standards. Concrete implementation is a future, separate deliverable strictly bound by this document.

---

## 1. Development Philosophy

- Development exists to **faithfully implement** the five locked handbooks (`01`–`05`), not to reinterpret them — any implementation decision that appears to require deviating from a locked document is escalated through the Decision Log (`14_DECISION_LOG.md`), never resolved unilaterally at code-writing time.
- Correctness, security, and maintainability are never traded away for short-term speed — this directly extends the Coding and Development Philosophies in `01_MASTER_HANDBOOK.md` Section 15.7–15.8.
- Every engineer and every AI coding assistant working on this codebase is expected to have internalized `00`–`05` before writing code; this document assumes that context and builds engineering practice on top of it rather than restating it.
- Code is written for the next engineer (human or AI) to read, not for the current author's convenience — clarity of intent is a deliverable, not a nicety.

---

## 2. Project Structure Standards

- The codebase is organized to make the System Architecture (`02_SYSTEM_ARCHITECTURE.md` Section 4) visible in its structure: the Client Layer, Core API Service Layer, Auth Service, Background Job Workers, Notification Service, and File/Media Service are each represented as clearly bounded areas of the codebase, not commingled.
- Structure mirrors architecture — a new engineer should be able to locate "where the Tenant Context Middleware lives" or "where the Attendance business logic lives" from the project structure alone, without tribal knowledge.
- No business logic lives outside the Core API Service Layer's boundaries (e.g., never embedded directly in a client application), consistent with the API-First Philosophy (`01_MASTER_HANDBOOK.md` Section 15.2).

---

## 3. Monorepo Standards

- School OS is developed as a **single monorepo** containing the backend service(s), shared libraries, and all client applications (Admin/Teacher/Parent/Student Portals, Public Website), reflecting the "one backend, many clients" principle (`02_SYSTEM_ARCHITECTURE.md` Section 4) and enabling shared type/contract definitions between API and clients.
- Shared code (validation rules, design tokens per `05_UI_UX_DESIGN_SYSTEM.md` Section 42, API contract types) lives in dedicated shared packages consumed by every application that needs them — never copy-pasted between applications.
- Each application and shared package within the monorepo has an independently well-defined boundary and responsibility, avoiding an undifferentiated single giant module.

---

## 4. Folder Structure Standards

- Folder structure follows a consistent, predictable convention applied uniformly across every application and package in the monorepo — a folder's purpose is discoverable by its name and position, not by reading its contents first.
- Folder structure separates concerns consistent with Clean Architecture Principles (Section 22): domain/business logic, data access, and presentation/API-surface layers are never mixed into the same folder.
- Test files are colocated or mirrored in a predictable, consistent location relative to the code they test (one convention, applied everywhere), consistent with the Testing Requirements (Section 29).

---

## 5. File Naming Standards

- File names follow one single, consistent casing and structure convention per file type across the entire codebase (e.g., one convention for backend service files, one for frontend component files) — mixed conventions within the same category are a defect, not a style preference.
- A file's name reflects its single primary responsibility; a file handling multiple unrelated responsibilities is a signal to split it, not to give it a compound, ambiguous name.
- Naming stays consistent with the resource and entity names already fixed in `03_DATABASE_ARCHITECTURE.md` Section 3 and `04_API_STANDARDS.md` Section 4 — a file implementing the Student resource is named recognizably after "Student," not a divergent internal term.

---

## 6. Component Naming Standards

- Frontend components are named for what they represent or do, using the same terminology as `05_UI_UX_DESIGN_SYSTEM.md` (e.g., a component implementing the Card pattern is named recognizably as a Card, not an internal codename).
- Component names are unique and unambiguous across the shared component library (`05_UI_UX_DESIGN_SYSTEM.md` Section 43 Component Reusability Standards) — no two components with different behavior share a confusingly similar name.
- Naming distinguishes generic, reusable components (named after their pattern, e.g., "Card") from domain-specific compositions of them (named after their business purpose, e.g., a Student summary card), so reusability intent is clear at a glance.

---

## 7. Module Organization Standards

- Code is organized by **business module** first (per `01_MASTER_HANDBOOK.md` Section 14: Student Information, Attendance, Fee & Finance, etc.), and by technical layer second within each module — this keeps a module's full vertical slice (data access, business logic, API surface) discoverable together, consistent with the Development Philosophy's "complete vertical slice per phase" principle (`01_MASTER_HANDBOOK.md` Section 15.8).
- Cross-module shared logic lives in clearly identified shared/common areas, never duplicated silently inside multiple modules.
- Module boundaries mirror the Entity-Relationship clusters in `03_DATABASE_ARCHITECTURE.md` Section 3 — a module never spans data ownership in a way that contradicts the Database Architecture's cluster boundaries.

---

## 8. API Development Rules

- Every endpoint implemented must conform exactly to `04_API_STANDARDS.md` — URL/resource naming, HTTP methods, request/response envelopes, pagination, filtering, sorting, authentication, authorization, and error format are never implemented ad hoc per endpoint.
- Every endpoint passes through the fixed request flow (`02_SYSTEM_ARCHITECTURE.md` Section 6): Gateway → Auth → Tenant Context → Authorization → Business Logic — an endpoint implementation never reorders or skips a layer for convenience.
- No endpoint is implemented before its shape has passed the API Lifecycle's "Approved" stage (`04_API_STANDARDS.md` Section 27) — implementation follows approval, never precedes or substitutes for it.

---

## 9. Backend Development Rules

- Backend services are implemented as the Core API Service Layer, Auth Service, Background Job Workers, Notification Service, and File/Media Service exactly as bounded in `02_SYSTEM_ARCHITECTURE.md` Section 4 — responsibilities are never blended across these boundaries for convenience.
- All backend components are designed stateless and horizontally replicable (`02_SYSTEM_ARCHITECTURE.md` Section 15) — no backend code stores durable, request-spanning state in local process memory.
- Backend code never queries the database without an established tenant context (`03_DATABASE_ARCHITECTURE.md` Section 1.3) — this is enforced structurally (Section 26 Security Development Rules), not left to individual developer discipline alone.

---

## 10. Frontend Development Rules

- Frontend applications consume only the API contracts defined in `04_API_STANDARDS.md` — no frontend code accesses the database or storage directly, per the API-First Philosophy.
- Every frontend screen and component is built from the shared component library (`05_UI_UX_DESIGN_SYSTEM.md` Section 43) and consumes design tokens (`05_UI_UX_DESIGN_SYSTEM.md` Section 42) rather than hardcoded visual values.
- Frontend code is built mobile-first (`05_UI_UX_DESIGN_SYSTEM.md` Section 2), with Compact-tier behavior implemented and verified before larger-tier enhancements are added.

---

## 11. Database Development Rules

- All schema changes strictly implement `03_DATABASE_ARCHITECTURE.md` — no table, relationship, or constraint is introduced that isn't traceable to an entity or relationship already approved in that document's Section 3, or explicitly reserved (e.g., Cluster F, Cluster I).
- Every tenant-owned table implements Row Level Security per the philosophy in `03_DATABASE_ARCHITECTURE.md` Section 5.2 as a non-optional, non-deferred part of that table's implementation — RLS is never "added later."
- Schema changes are always expressed as ordered, reversible migrations (`03_DATABASE_ARCHITECTURE.md` Section 2.8 Schema Versioning) — direct, unmigrated changes to any environment's schema are never permitted, including Development.

---

## 12. State Management Standards

- Client-side state is categorized consistently: server state (data owned by the API, per `04_API_STANDARDS.md`) is never treated the same as local UI state (e.g., a dialog's open/closed status) — each uses the state-management approach appropriate to its category, applied consistently across every frontend application.
- Server state is never duplicated into ad hoc local state that can silently drift from the API's actual data; server state is fetched, cached, and invalidated through one consistent, shared pattern platform-wide.
- No frontend component silently reimplements caching or synchronization logic already provided by the shared server-state layer.

---

## 13. Error Handling Standards

- Every layer (Backend, API, Frontend) handles errors consistent with its role in `04_API_STANDARDS.md` Section 9 (Standard Error Response Format) and `05_UI_UX_DESIGN_SYSTEM.md` Section 31 (Error States) — errors are never silently swallowed at any layer.
- Backend code distinguishes expected, business-rule errors (e.g., validation failure) from unexpected system errors, and handles each according to the API Error Codes Philosophy (`04_API_STANDARDS.md` Section 30) — an unexpected error never leaks internal detail (`04_API_STANDARDS.md` Section 7) to the client.
- Every error is logged with sufficient context (Section 14) to diagnose it without needing to reproduce it blind.

---

## 14. Logging Standards

- All logging conforms to the Logging Strategy in `02_SYSTEM_ARCHITECTURE.md` Section 13: structured, never free-text; includes request ID, tenant ID (where applicable), user role, component, and outcome at minimum.
- No log statement ever includes raw sensitive personal or financial data in plaintext, consistent with `02_SYSTEM_ARCHITECTURE.md` Section 13 and the Security Development Rules (Section 26).
- Logging is applied consistently at defined points (request entry/exit, error conditions, significant business events) rather than inconsistently sprinkled per developer preference.

---

## 15. Configuration Management

- Configuration that differs between Development, Staging, and Production (`02_SYSTEM_ARCHITECTURE.md` Section 15) is externalized from code — code behaves identically across environments except for its configured inputs.
- Configuration is never hardcoded inline where an externalized setting already exists for that purpose; a new configuration need is added as a proper configuration entry, not a code-level conditional keyed on environment name.
- Platform-level configuration (`03_DATABASE_ARCHITECTURE.md` Section 3.2 Platform Settings) and School-level configuration (School Settings) are read through their proper, tenant-aware access path — never cached or assumed globally in a way that would leak one tenant's configuration to another.

---

## 16. Environment Variable Standards

- Environment variables are used for deployment-specific, sensitive, or environment-varying values (connection strings, secrets, feature flags) — never for values that are actually fixed business rules belonging in configuration or code.
- Environment variables are named consistently (a single naming convention platform-wide) and documented centrally, so their purpose is never a mystery to a new engineer.
- Secrets are never committed to source control in any form, including example/default values that resemble real secrets; secrets management mechanics are governed by `09_SECURITY_GUIDE.md`.

---

## 17. Dependency Management

- New third-party dependencies are added deliberately, evaluated for maintenance status, security posture, and necessity — not added reflexively for convenience when existing dependencies or simple internal code would suffice.
- Dependency versions are pinned and updated through a deliberate, tested process, never left to drift silently, to protect the consistency guarantees in `02_SYSTEM_ARCHITECTURE.md` Section 15 (identical schema/behavior across environments extends to dependency versions).
- Dependencies are shared through the monorepo's shared packages (Section 3) wherever multiple applications need the same one, avoiding version drift between applications.

---

## 18. Code Reusability Rules

- Before writing new logic, the codebase is checked for existing logic that already solves the problem (mirroring `05_UI_UX_DESIGN_SYSTEM.md` Section 43's component-reuse rule, extended to all code) — duplication is a defect to catch in review, not a acceptable shortcut.
- Reusable logic is extracted to a shared location the first time it is needed in a second place — not preemptively over-abstracted before a real second use case exists.
- Reusability is balanced against Clean Architecture boundaries (Section 22): shared code never violates a module's ownership boundary just to avoid a small amount of duplication.

---

## 19. SOLID Principles

- **Single Responsibility** — every module, class, or function has one clear reason to change, mirroring the Module Organization Standards (Section 7).
- **Open/Closed** — code is structured to be extended (e.g., a new Business Module per `01_MASTER_HANDBOOK.md` Section 19) without modifying already-tested, stable existing code wherever reasonably achievable.
- **Liskov Substitution** — any implementation of a shared interface/contract must be fully substitutable for another without breaking the caller's expectations.
- **Interface Segregation** — consumers depend only on the parts of a contract they actually use, not forced to depend on unrelated capabilities bundled into an oversized interface.
- **Dependency Inversion** — business logic depends on abstractions (e.g., a Repository interface, Section 23), not directly on concrete infrastructure (e.g., a specific database client), enabling testability and consistency with Clean Architecture (Section 22).

---

## 20. DRY Principles

- Business rules, validation logic, and constants are defined in exactly one authoritative place and referenced everywhere they're needed — never redefined with the risk of drifting out of sync, directly extending `04_API_STANDARDS.md` Section 21's centralized-validation-reuse rule.
- DRY applies to *knowledge*, not superficially to *code shape* — two pieces of code that look similar but express unrelated business rules are not required to be merged; merging them would create an incorrect coupling.

---

## 21. KISS Principles

- The simplest design that correctly and completely satisfies the locked handbooks (`01`–`05`) is preferred over a more elaborate one — complexity is justified only by a real, documented requirement, never speculative future-proofing beyond what `01_MASTER_HANDBOOK.md` Section 19 (Future Expansion Strategy) and `03_DATABASE_ARCHITECTURE.md` Section 9 (Future Growth Strategy) already call for.
- Simplicity never comes at the cost of correctness, security, or the standards fixed in `02`, `03`, and `04` — KISS is a tiebreaker among compliant designs, not a license to skip requirements.

---

## 22. Clean Architecture Principles

- Code is layered consistent with `02_SYSTEM_ARCHITECTURE.md`'s component boundaries: presentation/API surface → business/domain logic → data access — dependencies point inward (outer layers depend on inner layers, never the reverse), so business logic never depends on a specific API framework or database technology detail.
- Business/domain logic (the rules defined across `01_MASTER_HANDBOOK.md` and `03_DATABASE_ARCHITECTURE.md`) is testable in isolation from the database and HTTP layers, consistent with Dependency Inversion (Section 19).
- Tenant isolation and authorization (`02_SYSTEM_ARCHITECTURE.md` Sections 5, 8) are enforced at the layer boundaries where context is resolved, not scattered arbitrarily throughout business logic.

---

## 23. Repository Pattern Standards

- Data access for each business entity (`03_DATABASE_ARCHITECTURE.md` Section 3) is encapsulated behind a Repository abstraction — business logic never issues raw data-access calls directly, consistent with Dependency Inversion (Section 19).
- Every Repository implementation enforces tenant-scoped access as a structural property of the Repository itself (`03_DATABASE_ARCHITECTURE.md` Section 5.1), so a caller cannot accidentally bypass tenant scoping by calling a Repository incorrectly.
- Repositories map directly to the entities and clusters defined in `03_DATABASE_ARCHITECTURE.md` Section 3 — a Repository is never introduced for a concept that doesn't correspond to an approved entity.

---

## 24. Service Layer Standards

- Business logic (validation beyond structural constraints, orchestration across multiple Repositories, business-rule enforcement) lives in a Service layer, distinct from both the API/controller layer and the Repository/data-access layer, per Clean Architecture (Section 22).
- Services are organized per Business Module (Section 7), each Service owning the business rules for its module, and calling other Services (never reaching directly into another module's Repositories) when cross-module orchestration is needed — preserving module boundaries.
- Services are where Audit Logging (`04_API_STANDARDS.md` Section 24) and Notification Event triggering (`02_SYSTEM_ARCHITECTURE.md` Section 11) are invoked consistently, since the Service layer is where a business-significant action is unambiguously known to have occurred.

---

## 25. Validation Standards

- Validation is layered exactly as fixed in `04_API_STANDARDS.md` Section 21 and `03_DATABASE_ARCHITECTURE.md` Section 7.4: API-layer validation first, Service-layer business-rule validation second, database constraints as the final backstop — no layer is skipped because "another layer already checks it."
- Validation rules are defined once per resource/entity and shared across every entry point that accepts that shape (Admin Portal, future Mobile App, etc.), consistent with `04_API_STANDARDS.md` Section 21.

---

## 26. Security Development Rules

- Every data-access code path is written assuming Row Level Security (`03_DATABASE_ARCHITECTURE.md` Section 5.2) is the last line of defense, not the only one — application-layer tenant scoping (Section 9) is implemented as if RLS did not exist, and vice versa; the two are independently correct.
- Authentication and Authorization checks (`02_SYSTEM_ARCHITECTURE.md` Sections 7–8) are implemented through shared, centrally-tested middleware/decorators — never reimplemented ad hoc per endpoint, eliminating the risk of an inconsistent, forgotten check.
- No client-supplied value is ever trusted for identity, role, tenant, or audit fields (`04_API_STANDARDS.md` Section 6) — this is enforced by construction (the server-resolved context is the only source used), not by a reviewer remembering to check for it.
- Detailed security implementation practices (secrets, encryption, dependency vulnerability scanning) are governed by `09_SECURITY_GUIDE.md`; this document fixes the development-time discipline that supports them.

---

## 27. Performance Development Rules

- Every data-access implementation follows the Query Optimization Philosophy (`03_DATABASE_ARCHITECTURE.md` Section 6.4) and Index Strategy (`03_DATABASE_ARCHITECTURE.md` Section 6.1) — no code path is merged that requires an unindexed or unbounded query against a table with tenant-scale growth potential.
- Every collection endpoint's implementation includes pagination (`04_API_STANDARDS.md` Section 10) from its first version — pagination is never retrofitted after an endpoint is found to be slow.
- Long-running operations are implemented as Background Jobs (`02_SYSTEM_ARCHITECTURE.md` Section 4.6) from the outset when they are known to exceed the relevant API Performance Standards category (`04_API_STANDARDS.md` Section 28), not converted reactively after a production incident.

---

## 28. Caching Rules

- Caching is implemented exactly per the Caching Strategy (`02_SYSTEM_ARCHITECTURE.md` Section 12): tenant-scoped cache keys, invalidate-on-write, applied only to read-heavy, low-volatility data — caching is never introduced for real-time-sensitive data without an explicit, documented exception.
- No cache key is ever constructed in a way that could resolve to more than one tenant's data (`02_SYSTEM_ARCHITECTURE.md` Section 12) — this is verified explicitly in code review (Section 30) as a tenant-isolation-adjacent concern, not treated as a purely technical caching detail.

---

## 29. Testing Requirements

- Every implemented endpoint meets the mandatory test categories fixed in `04_API_STANDARDS.md` Section 31 (contract/schema, authorization including negative cases, validation) plus tenant-isolation testing as a first-class category — no endpoint reaches "Active" lifecycle status (`04_API_STANDARDS.md` Section 27) without these.
- Business/domain logic (Section 22) is unit-tested in isolation from the database and HTTP layers, enabled specifically by the Clean Architecture and Repository Pattern standards (Sections 22–23).
- Detailed testing methodology, tooling, and coverage targets are owned by `10_TESTING_GUIDE.md`; this document fixes the non-negotiable minimum categories every implementation must satisfy.

---

## 30. Code Review Standards

- No code is merged without review by at least one other qualified reviewer (human or a designated AI-assisted review process) — self-merged code is not permitted for any change touching business logic, data access, or security-relevant paths.
- Every review explicitly checks conformance to the locked handbooks (`01`–`05`) relevant to the change — a review is incomplete if it only checks local code style and misses a violation of, e.g., tenant isolation or API standards.
- Review feedback is resolved before merge, not deferred as "fix later" for anything touching security, tenant isolation, or data integrity (Sections 26, `03_DATABASE_ARCHITECTURE.md` Section 7).

---

## 31. Documentation Standards

- Every module, Service, and Repository documents its purpose and its relationship to the Business Module and Database cluster it implements (`01_MASTER_HANDBOOK.md` Section 14, `03_DATABASE_ARCHITECTURE.md` Section 3), so intent is never left to be reverse-engineered from code alone.
- Every endpoint's documentation conforms to `04_API_STANDARDS.md` Section 25 before that endpoint reaches "Documented" lifecycle status (`04_API_STANDARDS.md` Section 27).
- Documentation is kept current as a required part of the change itself (Section 34 Feature Development Workflow), not deferred to a separate, frequently-skipped follow-up task.

---

## 32. Git Commit Standards

- Commit messages are structured and descriptive, clearly stating what changed and, where not obvious, why — consistent with the Documentation Standards' intent-preservation goal (Section 31).
- Commits are scoped to a single logical change; unrelated changes are never bundled into one commit, so history remains a reliable, reviewable record.
- Commit messages reference the relevant Business Module or handbook section being implemented where applicable, strengthening traceability back to `01_MASTER_HANDBOOK.md` Section 14 and this document's Feature Development Workflow (Section 34).

---

## 33. Versioning Standards

- The API versioning strategy (`04_API_STANDARDS.md` Section 2) is the authoritative versioning model for anything client-facing; this document's versioning standard governs internal artifacts (shared packages, schema migrations per `03_DATABASE_ARCHITECTURE.md` Section 2.8) consistently with that same discipline: stable contracts, explicit breaking-change handling, no silent in-place breakage.
- Shared internal packages (Section 3) are versioned so that a breaking change to a shared package is never silently consumed by a dependent application without an explicit, deliberate update.

---

## 34. Feature Development Workflow

- Every feature follows the phase-and-module discipline in `01_MASTER_HANDBOOK.md` Sections 15.8 and 19 (Development Philosophy, Future Expansion Strategy): design/approval → database (if needed) → API → frontend → validation → permissions → testing → documentation, delivered as a complete vertical slice, never partial.
- No feature begins implementation before its shape is consistent with the locked `01`–`05` handbooks; where a feature appears to require a change to those documents, that change is proposed and approved (via `14_DECISION_LOG.md`) before implementation, never implemented first and reconciled after.
- Every feature's completion is measured against the Definition of Done (Section 39), not against "it works on my machine."

---

## 35. Bug Fix Workflow

- Every bug fix starts by identifying which layer(s) failed to uphold a rule fixed in `01`–`06` (e.g., a missed tenant-scoping check, a missing validation rule) — the fix addresses the root cause at the correct layer, not a superficial symptom at the wrong layer.
- Bug fixes affecting business-significant data include a determination of whether existing data was corrupted and, if so, a deliberate, reviewed remediation — a bug fix that changes future behavior without addressing already-affected historical data is not considered complete.
- Every non-trivial bug fix includes a regression test (Section 29) that would have caught the bug, preventing silent recurrence.

---

## 36. Refactoring Rules

- Refactoring changes code structure without changing observable behavior; any refactor that would change API contracts (`04_API_STANDARDS.md`) or database schema (`03_DATABASE_ARCHITECTURE.md`) is not a refactor — it is a feature/architecture change subject to Section 34's approval workflow.
- Refactors are covered by existing tests (Section 29) before they begin; a refactor undertaken in an area with insufficient test coverage adds that coverage first, rather than refactoring "blind."
- Refactoring is continuous, small-scope, and reviewed like any other change (Section 30) — large, sweeping refactors are broken into reviewable increments rather than landed as a single, hard-to-review change.

---

## 37. Technical Debt Management

- Technical debt (a deliberate, documented shortcut taken under a real constraint) is distinguished from defects (an unintentional violation of these standards) — debt is tracked explicitly, defects are fixed, not tracked as "acceptable."
- Any deliberate deviation from `01`–`06` standards, taken under approved exception, is logged in `14_DECISION_LOG.md` with its reason and a plan to resolve it — silent, undocumented deviation from the locked handbooks is never permitted, regardless of the pressure to ship quickly.
- Technical debt is revisited on a regular cadence rather than accumulating indefinitely; debt that compounds risk to tenant isolation or security (Section 26) is prioritized above general-purpose debt.

---

## 38. AI-Assisted Development Rules

- AI coding assistants (including this project's own use of Claude, per `01_MASTER_HANDBOOK.md` Section 18 Future AI Integration Points, applied reflexively to the engineering process itself) are held to the exact same standards in this document as human engineers — no relaxed review, testing, or security bar for AI-generated code.
- AI-assisted code changes are reviewed with the same rigor as Section 30 (Code Review Standards), with specific attention to tenant isolation, authorization, and validation, since these are the categories most likely to be subtly wrong in generated code that otherwise looks plausible.
- AI coding assistants are expected to consult the locked handbooks (`00`–`05`) as authoritative context before generating code, exactly as this document requires of human engineers (Section 1) — an AI assistant's own training knowledge never overrides a locked project decision.
- Any AI-proposed deviation from a locked handbook is treated as a proposal requiring the same explicit approval as a human-proposed one (Section 34), never auto-applied.

---

## 39. Definition of Done

A feature, endpoint, or change is **Done** only when all of the following are true simultaneously — this is the binding, non-negotiable checklist inherited from and elaborating on `01_MASTER_HANDBOOK.md` Section 16 (Quality Standards):

1. Implements the relevant locked handbook(s) exactly, with no undocumented deviation.
2. Database changes (if any) pass Row Level Security and referential integrity as specified in `03_DATABASE_ARCHITECTURE.md`.
3. API surface (if any) conforms fully to `04_API_STANDARDS.md`.
4. UI (if any) conforms fully to `05_UI_UX_DESIGN_SYSTEM.md`, including mobile-first, accessibility, and Dark Mode/i18n readiness.
5. All mandatory test categories (Section 29) pass, including tenant-isolation and authorization negative tests.
6. Code has passed review (Section 30) with all blocking feedback resolved.
7. Documentation (Section 31) is complete and current.
8. Logging, monitoring, and audit logging (Sections 14, 26; `04_API_STANDARDS.md` Section 24) are implemented and verified, not merely planned.
9. No known regression to existing functionality has been introduced.
10. Any accepted technical debt (Section 37) is explicitly logged, not silently left undocumented.

---

## 40. Engineering Quality Gates

- **Pre-merge gate:** code review (Section 30) passed, all mandatory tests (Section 29) passing, no unresolved blocking feedback.
- **Pre-deployment gate (per environment promotion, `02_SYSTEM_ARCHITECTURE.md` Section 15):** full Definition of Done (Section 39) satisfied for everything included in the release; no unresolved Section 37 technical debt tagged as blocking.
- **Pre-phase-completion gate:** every module targeted for the phase (`07_PHASE_DEVELOPMENT_PLAN.md`) independently satisfies the Definition of Done as a complete vertical slice, consistent with `01_MASTER_HANDBOOK.md` Section 15.8 — a phase is never marked complete with partially-done modules.
- No gate is bypassed for schedule pressure; a missed gate delays the release or phase, it does not lower the bar, consistent with the Quality Standards in `01_MASTER_HANDBOOK.md` Section 16.

---

## 41. Explicit Non-Goals of This Document

- This document does not generate source code, SQL, or API implementations of any kind.
- This document does not define literal folder trees beyond conceptual, illustrative standards (Sections 2–4).
- This document does not define specific testing tools, coverage percentages, or CI/CD tooling — those are owned by `10_TESTING_GUIDE.md` and `08_DEPLOYMENT_GUIDE.md`.
- This document does not define detailed security implementation mechanics (secrets management, encryption specifics) — those are owned by `09_SECURITY_GUIDE.md`.
- This document does not define Git branching strategy specifics or CI pipeline configuration — those are operational details owned by `12_GIT_WORKFLOW.md` and `08_DEPLOYMENT_GUIDE.md`.

---

**End of 06_DEVELOPMENT_RULES.md**
