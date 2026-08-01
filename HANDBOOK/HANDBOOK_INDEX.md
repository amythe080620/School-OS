# HANDBOOK_INDEX.md
## School OS — Handbook Index

**Version:** 1.0
**Status:** LOCKED (Foundation Set)
**Architecture State:** APPROVED
**Purpose of this file:** A single, authoritative index of every handbook document — its purpose, scope, dependencies, cross-references, version, and status — so any engineer or AI coding assistant can navigate the constitution without reading all documents linearly.

---

## 00_PROJECT_RULES.md

- **Purpose:** Establishes the permanent, foundational meta-rules governing how the entire handbook itself is produced and treated.
- **Scope:** Process rules only (no code, no architecture, no business content).
- **Dependencies:** None — this is the root document.
- **Cross-References:** Referenced by every other document as the ultimate authority on handbook governance.
- **Version:** 1.0
- **Status:** 🔒 LOCKED

---

## 01_MASTER_HANDBOOK.md

- **Purpose:** Defines the business vision, mission, goals, multi-tenant philosophy, roles, scope, business modules, and product principles for School OS.
- **Scope:** Business and product-level governance — no code, SQL, APIs, or database tables.
- **Dependencies:** `00_PROJECT_RULES.md`.
- **Cross-References:** Foundational source for all technical documents (`02`–`07`); defines the Glossary (Tenant/School/Branch/Role/Permission/Module/Phase) that every other document inherits; defines the 11 Business Modules sequenced in `07`.
- **Version:** 1.0
- **Status:** 🔒 LOCKED

---

## 02_SYSTEM_ARCHITECTURE.md

- **Purpose:** Defines the complete technical system architecture — components, request/auth/authz flow, storage, notifications, caching, logging, monitoring, deployment, scalability, resilience, backup/DR, and reserved future AI integration points.
- **Scope:** Architecture only — no SQL, no API contracts, no application code.
- **Dependencies:** `01_MASTER_HANDBOOK.md`.
- **Cross-References:** Implements the Mobile-First/API-First/Multi-Tenant/Security philosophies from `01`; its component boundaries (Auth Service, Tenant Context Middleware, Core API, Background Jobs, Notification Service, File/Media Service) are the structural basis for `03`, `04`, `06`, and `07`.
- **Version:** 1.0
- **Status:** 🔒 LOCKED

---

## 03_DATABASE_ARCHITECTURE.md

- **Purpose:** Defines the complete PostgreSQL database philosophy, standards, entity-relationship design (11 domain clusters), data ownership model, security (RLS), performance, integrity, backup, and growth strategy to 10,000 schools.
- **Scope:** Database philosophy, standards, and conceptual entity design only — no SQL, no CREATE TABLE statements, no migrations, no column definitions.
- **Dependencies:** `01_MASTER_HANDBOOK.md`, `02_SYSTEM_ARCHITECTURE.md`.
- **Cross-References:** Implements the single-database, tenant-isolated model from `02` Section 5; its 11 clusters (A–K) map directly to the 11 Business Modules in `01` Section 14; its entity/ownership model is the binding foundation for `04`'s resource naming and `06`'s Repository Pattern.
- **Version:** 1.0
- **Status:** 🔒 LOCKED

---

## 04_API_STANDARDS.md

- **Purpose:** Defines the complete REST API constitution — versioning, naming, HTTP methods, request/response envelopes, pagination/filtering/sorting/search, auth/authz, tokens, rate limiting, idempotency, validation, file uploads, notifications, audit logging, documentation, deprecation, lifecycle, performance, monitoring, error codes, and testing.
- **Scope:** API philosophy and standards only — no endpoint implementations, controllers, business logic, or OpenAPI/Swagger specification.
- **Dependencies:** `01_MASTER_HANDBOOK.md`, `02_SYSTEM_ARCHITECTURE.md`, `03_DATABASE_ARCHITECTURE.md`.
- **Cross-References:** Implements the API-First Philosophy from `01`; its request flow mirrors `02`'s Authentication/Authorization Flow exactly; every resource name traces to a `03` entity; is the binding contract layer `05` (frontend consumption) and `06` (API Development Rules) must conform to.
- **Version:** 1.0
- **Status:** 🔒 LOCKED

---

## 05_UI_UX_DESIGN_SYSTEM.md

- **Purpose:** Defines the complete mobile-first design system — breakpoints, grid, layout, navigation, typography, color, spacing, components (buttons, forms, tables, cards, dialogs), states (loading/empty/error/offline), accessibility (WCAG 2.1 AA), dark mode, i18n, branding, design tokens, and future mobile-app consistency.
- **Scope:** Design philosophy, standards, and patterns only — no React, HTML, CSS, or Tailwind code.
- **Dependencies:** `01_MASTER_HANDBOOK.md`, `02_SYSTEM_ARCHITECTURE.md`, `03_DATABASE_ARCHITECTURE.md`, `04_API_STANDARDS.md`.
- **Cross-References:** Implements the Mobile-First and UI/UX Philosophies from `01`; consumes `04`'s pagination/filtering/error contracts for its List/Table/Error-State patterns; is the binding visual constitution `06`'s Frontend Development Rules must conform to.
- **Version:** 1.0
- **Status:** 🔒 LOCKED

---

## 06_DEVELOPMENT_RULES.md

- **Purpose:** Defines the complete software engineering constitution — project/folder/naming standards, backend/frontend/database rules, SOLID/DRY/KISS/Clean Architecture, Repository/Service layer patterns, security/performance/caching rules, testing, code review, documentation, Git, versioning, feature/bug/refactor workflows, technical debt, AI-assisted development rules, Definition of Done, and Quality Gates.
- **Scope:** Engineering standards, philosophy, workflow, and quality rules only — no source code, SQL, APIs, or literal folder trees.
- **Dependencies:** `01_MASTER_HANDBOOK.md`, `02_SYSTEM_ARCHITECTURE.md`, `03_DATABASE_ARCHITECTURE.md`, `04_API_STANDARDS.md`, `05_UI_UX_DESIGN_SYSTEM.md`.
- **Cross-References:** Operationalizes every architectural, database, API, and design principle from `01`–`05` into engineering practice; its Definition of Done (Section 39) and Quality Gates (Section 40) are the binding completion criteria referenced by `07`'s Exit Criteria.
- **Version:** 1.0
- **Status:** 🔒 LOCKED

---

## 07_PHASE_DEVELOPMENT_PLAN.md

- **Purpose:** Defines the complete implementation roadmap — 8 sequenced phases (Foundation → People & Academic Structure → Daily Academic Operations → Communication [MVP] → Fee & Finance → Reporting & Analytics → Hardening & Beta → Production Release), each with Objective, Scope, Inputs, Outputs, Dependencies, Acceptance Criteria, Required Testing, Documentation, Review, and Approval, plus governance (risk, change, release management, MVP/Beta/Production/Maintenance strategy).
- **Scope:** Implementation roadmap, governance process, quality gates, and delivery workflow only — no source code, SQL, APIs, or UI.
- **Dependencies:** `01_MASTER_HANDBOOK.md`, `02_SYSTEM_ARCHITECTURE.md`, `03_DATABASE_ARCHITECTURE.md`, `04_API_STANDARDS.md`, `05_UI_UX_DESIGN_SYSTEM.md`, `06_DEVELOPMENT_RULES.md`.
- **Cross-References:** Sequences delivery of all 11 Business Modules from `01` Section 14 and the Website CMS domain from `03` Section 3.9; applies `06`'s Definition of Done and Quality Gates as its own Exit Criteria mechanism; every phase's Required Review/Approval mirrors the same discipline used to build `00`–`06` themselves.
- **Version:** 1.0
- **Status:** 🔒 LOCKED

---

## 08_DEPLOYMENT_GUIDE.md

- **Purpose:** Defines the complete deployment guide — infrastructure/cloud model, environment strategy and promotion path, CI/CD pipeline, database deployment and high availability, backup strategy, RPO/RTO recovery objectives, restore/disaster-recovery procedures, rollback procedures, scaling and capacity planning, rate-limit configuration, monitoring infrastructure, secrets deployment, zero-downtime deployment, environment parity, and deployment quality gates.
- **Scope:** Deployment philosophy, standards, operational procedures, and numeric operational parameters only — no infrastructure-as-code, CI/CD pipeline scripts, Dockerfiles, Kubernetes manifests, or cloud-provider configuration.
- **Dependencies:** `01_MASTER_HANDBOOK.md`, `02_SYSTEM_ARCHITECTURE.md`, `03_DATABASE_ARCHITECTURE.md`, `04_API_STANDARDS.md`, `06_DEVELOPMENT_RULES.md`, `07_PHASE_DEVELOPMENT_PLAN.md`.
- **Cross-References:** Fills in every operational parameter `01`–`07` explicitly deferred to it — RPO (15 min)/RTO (4 hr) targets, backup schedule/retention/tooling, archiving thresholds (`03` Section 6.5), environment promotion procedure (`02` Section 15), and CI/CD/IaC posture (`02` Section 20, `06` Section 41); its multi-AZ high-availability floor and single-region risk mitigation directly support the Availability NFR in `01` Section 17.
- **Version:** 1.0
- **Status:** 🔒 LOCKED

---

## 09_SECURITY_GUIDE.md

- **Purpose:** Defines the complete security constitution — Zero Trust architecture, authentication/authorization/RBAC hardening, multi-tenant security, RLS operational requirements, session management, JWT/refresh token policy (with numeric expiry/rotation), password policy, MFA strategy, API/input/injection/XSS/CSRF/file-upload security, secrets/encryption/key management, audit logging, security monitoring, threat detection, incident response, backup/DR/business-continuity security, privacy, compliance strategy, vulnerability/dependency management, secure development lifecycle, and penetration testing.
- **Scope:** Security standards, governance, architecture, and operational policy only — no source code, SQL, firewall rules, or infrastructure configuration.
- **Dependencies:** `01_MASTER_HANDBOOK.md`, `02_SYSTEM_ARCHITECTURE.md`, `03_DATABASE_ARCHITECTURE.md`, `04_API_STANDARDS.md`, `05_UI_UX_DESIGN_SYSTEM.md`, `06_DEVELOPMENT_RULES.md`, `07_PHASE_DEVELOPMENT_PLAN.md`, `08_DEPLOYMENT_GUIDE.md`.
- **Cross-References:** Fills in every security-implementation detail deferred to it across all eight prior documents — RBAC Permission-configurability limits (`01` §12), token/session storage mechanics (`02` §7, `04` §16-17), secrets/encryption/vulnerability-management posture (`04` §18, `06` §16/26, `08` §14) — closing the last major forward-reference chain in the Foundation Set.
- **Version:** 1.0
- **Status:** 🔒 LOCKED

---

## 10_TESTING_GUIDE.md

- **Purpose:** Defines the complete testing constitution — testing philosophy, QA strategy, test pyramid, unit/integration/API/UI/E2E/regression testing, performance/load/stress testing, security/accessibility/cross-browser/cross-device/mobile testing, database and multi-tenant isolation testing, backup/DR testing, UAT, smoke/sanity/release-readiness testing, bug lifecycle, defect severity/priority, test data management, test environment strategy, test automation, CI/CD testing integration, coverage standards, quality gates, and testing metrics.
- **Scope:** Testing governance, standards, methodology, and quality process only — no source code, test code, SQL, or automation scripts.
- **Dependencies:** All nine prior documents (`01`–`09`).
- **Cross-References:** Treats the mandatory test categories already fixed in `04` §31, `06` §29, and `09` §6/11/31 as a floor it builds on, never redefines; delivers the methodology, tooling approach, and coverage targets (80% Service-layer floor, 100% mandatory-category coverage) that `01`, `04`, `06`, `07`, `08`, and `09` each explicitly deferred to it.
- **Version:** 1.0
- **Status:** 🔒 LOCKED

---

## Documents Referenced But Not Yet Created

The following documents are referenced throughout the foundation set as future, separate deliverables. They do not yet exist and are **not** part of the Version 1.0 Foundation Documentation Package:

| Document | Referenced By | Purpose (per references) |
|---|---|---|
| `11_CODING_STANDARDS.md` | `01` | Referenced by title only in `01`'s document list (Section 0 handbook index); detailed content not yet authored |
| `12_GIT_WORKFLOW.md` | `06`, `07`, `08` | Branching model, naming conventions, merge mechanics |
| `13_PRODUCTION_CHECKLIST.md` | *(not yet referenced by title in any locked document; implied by `07` Phase 8 Production Release Plan)* | Production Release operational checklist |
| `14_DECISION_LOG.md` | `01`, `04`, `06`, `07`, `08`, `09`, `10` | Record of approved deviations, decisions, and risk mitigations |

---

**End of HANDBOOK_INDEX.md**
