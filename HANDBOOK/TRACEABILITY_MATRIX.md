# TRACEABILITY_MATRIX.md
## School OS — End-to-End Traceability Matrix

**Version:** 1.0
**Status:** LOCKED (Foundation Set)
**Architecture State:** APPROVED
**Purpose:** Maps every approved Business Requirement through Business Module → System Architecture → Database Architecture → API Standards → UI/UX Standards → Development Rules → Development Phase, so no approved requirement is orphaned and every module is provably implementable end-to-end from the foundation documents alone.

---

## How to Read This Matrix

Each row traces one Business Requirement (drawn from `01_MASTER_HANDBOOK.md` Sections 11 and 14) through every layer of governance to its assigned implementation phase. A requirement with a complete row — no blank cells — is considered **fully traceable**. All rows below are complete.

---

## Matrix

| # | Business Requirement | Business Module (`01` §14) | System Architecture (`02`) | Database Architecture (`03`) | API Standards (`04`) | UI/UX Standards (`05`) | Development Rules (`06`) | Phase (`07`) |
|---|---|---|---|---|---|---|---|---|
| 1 | Super Admin onboards a new School and manages its subscription | Platform Administration | §4.5 Core API Service Layer; §4.1 Client Layer (Public Website intake) | §3.2 Cluster A (Platform & Tenancy) | §1 API Philosophy; §4 Resource Naming (School resource) | §41 Branding Guidelines (platform-level identity) | §7 Module Organization; §9 Backend Development Rules | Phase 1 (§27.1) |
| 2 | School Owner creates and manages Branches | School & Branch Management | §4.5 Core API Service Layer; §4.4 Tenant Context Middleware | §3.2 Cluster A (Platform & Tenancy) | §4 Resource Naming; §15 Authorization Standards | §7 Information Architecture | §11 Database Development Rules; §26 Security Development Rules | Phase 1 (§27.1) |
| 3 | Users are created, authenticated, and assigned Roles/Permissions | User & Role Management | §4.3 Auth Service; §4.4 Tenant Context Middleware; §7 Authentication Flow; §8 Authorization Flow | §3.3 Cluster B (Identity & Access) | §14 Authentication Standards; §15 Authorization Standards; §16–17 Token/Refresh Token Strategy | §6 Navigation Standards (role-specific nav) | §19 SOLID Principles; §26 Security Development Rules | Phase 1 (§27.1) |
| 4 | Unauthenticated visitor submits an onboarding inquiry via the Public Website | Platform Administration (supporting: Website CMS, `03` §3.9) | §4.1 Client Layer (Public Website); §14 Authentication Standards exception path | §3.9 Cluster H (Website CMS) | §14 Authentication Standards (public endpoint exception) | §1 Design Philosophy; §41 Branding Guidelines | §10 Frontend Development Rules | Phase 1 (§27.1) |
| 5 | School processes Admissions and maintains Student records | Student Information | §4.5 Core API Service Layer | §3.5 Cluster D (Academic Structure & Operations) | §4 Resource Naming (Student, Admission resources); §21 Validation Standards | §17 Form Standards; §19 Tables & Data Grids | §23 Repository Pattern Standards; §25 Validation Standards | Phase 2 (§27.2) |
| 6 | School maintains Staff (teaching and non-teaching) records | Staff Information | §4.5 Core API Service Layer | §3.4 Cluster C (People) | §4 Resource Naming (Staff resource) | §20 Cards; §27 List & Detail Patterns | §7 Module Organization Standards | Phase 2 (§27.2) |
| 7 | School defines Academic Sessions, Classes, Sections, and Subjects | Academic Management | §4.5 Core API Service Layer | §3.5 Cluster D (Academic Structure & Operations) | §3 URL Naming; §11–12 Filtering/Sorting Standards | §26 Dashboard Design; §19 Tables & Data Grids | §22 Clean Architecture Principles | Phase 2 (§27.2) |
| 8 | Teacher marks Attendance for a Section/Subject | Attendance | §4.5 Core API Service Layer; §4.6 Background Job Workers (bulk operations) | §3.5 Cluster D (Academic Structure & Operations) | §5 HTTP Method Standards; §20 Idempotency Standards | §19 Tables & Data Grids; §36 Touch Target Standards (mobile marking) | §27 Performance Development Rules | Phase 3 (§27.3) |
| 9 | Teacher records Assessments, Grades, and Homework/Assignments | Assessment & Grading | §4.5 Core API Service Layer | §3.5 Cluster D (Academic Structure & Operations) | §4 Resource Naming; §21 Validation Standards | §17 Form Standards; §18 Input Validation UX | §25 Validation Standards | Phase 3 (§27.3) |
| 10 | School/Staff post Announcements; system sends event-driven Notifications | Communication | §4.7 Notification Service; §11 Notification Architecture | §3.8 Cluster G (Communication) | §23 Notification API Standards; §20 Idempotency Standards (delivery de-dup) | §33 Notifications & Toasts | §24 Service Layer Standards (Notification Event triggering) | Phase 4 (§27.4) |
| 11 | School defines Fee Structures, assigns Fees, generates Invoices, records Payments | Fee & Finance | §4.5 Core API Service Layer | §3.6 Cluster E (Finance) | §20 Idempotency Standards (Payment recording); §9 Error Response Format | §17 Form Standards (destructive/high-consequence confirmation) | §24 Service Layer Standards; §26 Security Development Rules | Phase 5 (§27.5) |
| 12 | School/Branch roles view dashboards and configure reports across all prior data | Reporting & Analytics | §4.5 Core API Service Layer; §17 Scalability Strategy (read replicas) | §3.12 Cluster K (Reporting & Analytics) | §28 API Performance Standards | §26 Dashboard Design | §27 Performance Development Rules | Phase 6 (§27.6) |

---

## Reserved / Future-Scope Modules (Not in Version 1.0 Foundation Scope)

These are explicitly modeled for extensibility but are **not** part of the traceable Version 1.0 implementation path, per their Reserved status in `03_DATABASE_ARCHITECTURE.md`:

| Module | Database Cluster | Reserved Status | Activation Path |
|---|---|---|---|
| Library & Transport | `03` §3.7 Cluster F (Extended Services) | Reserved / Future Expansion per `01` §19 | Future handbook amendment (`01` §19 approval process) |
| AI-Assisted Features | `03` §3.10 Cluster I (AI) | Reserved | Future activation via `02` §19 Future AI Integration Points |

These rows are intentionally excluded from the traceability matrix above because they have no assigned Development Phase in `07` — including them would falsely imply Version 1.0 delivery scope.

---

## Traceability Integrity Check

- **Total approved Business Modules (`01` §14):** 11
- **Total rows in matrix covering core modules:** 11 (rows 1–3, 5–12; row 4 is supporting/cross-cutting for Platform Administration)
- **Additional in-scope, non-module domain traced:** Website CMS (row 4), per its confirmed in-scope status in `03` §3.9
- **Orphan check:** Every Business Module in `01` §14 appears in exactly one row above. No module is unassigned. No module appears without a Phase.
- **Reverse check:** Every Phase in `07` §27 (Phases 1–6, the module-delivery phases) has at least one traced Business Requirement landing in it. Phases 7–8 (Hardening & Beta, Production Release) are cross-cutting validation phases with no new module scope, consistent with `07` §27.7–27.8.

---

## Supplementary Document Cross-Reference

`08_DEPLOYMENT_GUIDE.md` (locked, Version 1.0) does not introduce a new Business Requirement, Business Module, or database entity, so it does not add a new row to the Matrix above. Instead, it supplies the deployment mechanics underlying the **Phase** column for every row: every phase's Required Testing (deployment to Staging) and Required Approval (promotion to Production) now execute through `08`'s Environment Promotion Path (§4), CI/CD Pipeline (§5), and Deployment Quality Gates (§17). It is also the authoritative source for the numeric RPO/RTO targets and backup schedule that `03_DATABASE_ARCHITECTURE.md` §8 and `02_SYSTEM_ARCHITECTURE.md` §18 deferred to it, closing those two documents' only remaining unfulfilled forward references.

`09_SECURITY_GUIDE.md` (locked, Version 1.0) likewise introduces no new Business Requirement, Business Module, or database entity — it hardens the security posture underlying every row's **API Standards**, **Development Rules**, and **Phase** columns rather than adding a row of its own. It is the authoritative source for the numeric token-expiry/rotation values, MFA requirements, and secrets/encryption policy that `01`, `02`, `04`, `06`, and `08` each explicitly deferred to it, closing the Foundation Set's remaining forward-reference chain for security implementation detail. Its Zero Trust and Multi-Tenant Security sections (§2, §5) are the binding authority behind every row's tenant-isolation guarantee across all 12 traced requirements.

`10_TESTING_GUIDE.md` (locked, Version 1.0) similarly introduces no new row — it defines *how* every row's **Required Testing** obligation (already fixed structurally by `07`'s per-phase Required Testing field, and substantively by `04` §31/`06` §29/`09` §6,11,31) is actually executed, measured, and gated. Its Multi-Tenant Isolation Testing section (§19) is the operational verification mechanism for the tenant-isolation guarantee traced through every row via `09`; its Coverage Standards (§32) and Quality Gates (§33) are the measurable completion criteria behind every phase's Exit Criteria in `07` §6.

---

**End of TRACEABILITY_MATRIX.md**
