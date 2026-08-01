# 01_MASTER_HANDBOOK.md
## School OS — Master Handbook
### Multi-Tenant School Management SaaS Platform

**Document Status:** 🔒 LOCKED — Approved & Ratified as Permanent Project Constitution (Phase 0) — Revision 2 (Post Enterprise Architecture Review). No further modification without explicit owner-approved revision request.
**Version:** 1.0
**Status:** LOCKED
**Architecture State:** APPROVED
**Document Owner:** Chief Enterprise Software Architect
**Audience:** Software Architects, Backend Developers, Frontend Developers, UI/UX Designers, QA Engineers, DevOps Engineers, AI Coding Assistants, and all future team members
**Authority:** This document is part of the permanent project constitution as defined in `00_PROJECT_RULES.md`. All decisions, designs, and implementations across the project must align with this handbook.

---

## 1. Project Vision

School OS exists to become the operating system for schools — a single, unified, multi-tenant SaaS platform that consolidates the fragmented tools schools currently rely on (spreadsheets, paper records, disconnected apps, and manual processes) into one secure, reliable, and scalable digital backbone.

The long-term vision is for School OS to function the way an operating system functions for a computer: an invisible but essential foundation on top of which every school activity — academic, administrative, financial, and communicative — runs smoothly, securely, and predictably.

School OS is designed from day one as a commercial, multi-tenant SaaS product, not a single-school internal tool. Every architectural, product, and engineering decision must respect this reality.

---

## 2. Glossary & Key Definitions

To eliminate ambiguity across all handbook documents, the following terms have precise, fixed meanings throughout the entire project. No document, module, or implementation may redefine these terms.

- **Platform** — The complete School OS system as a whole, operated by a single platform operator.
- **Tenant / Organization / School** — The top-level, isolated business entity onboarded onto the platform. **The School (Organization) is the exclusive tenant boundary of the system.** All data isolation guarantees are defined at this level.
- **Branch** — A sub-unit that exists strictly *within* a single School (tenant). A Branch is never a tenant itself, has no independent existence outside its parent School, and can never be shared, merged, or transferred across Schools.
- **Super Admin** — The single platform-operator role that exists above and outside all tenants, responsible for platform-wide governance.
- **Module** — A distinct, independently deliverable business capability (e.g., Attendance Module, Fee Module) as defined in Section 12.
- **Phase** — A scoped, sequential unit of development defined in `07_PHASE_DEVELOPMENT_PLAN.md`. Phases are delivery milestones; Modules are functional capabilities. A phase may deliver one or more modules, but a module is never split across unrelated, non-adjacent phases.
- **Role** — A named category of user (see Section 10) that determines the *type* of actor within the system.
- **Permission** — A specific, granular capability (e.g., "create student record") that is *assigned to* a Role. Roles and Permissions are distinct concepts: Roles are fixed by the platform; the specific Permissions bound to certain configurable roles may vary by School within limits defined in `04_API_STANDARDS.md` and `09_SECURITY_GUIDE.md`.
- **Tenant Context** — The mandatory, explicit School (and, where applicable, Branch) scope attached to every request, record, and query in the system.

---

## 3. Product Mission

To give schools, school groups, and educational networks a single trusted platform to manage students, staff, academics, operations, and communication — while giving a platform operator (the Super Admin layer) the ability to onboard, manage, and scale many independent schools on shared, secure infrastructure.

School OS's mission is fulfilled when:
- A school can be onboarded and made operational without custom engineering work.
- Each school experiences the platform as if it were built exclusively for them.
- Data belonging to one school is never visible, accessible, or leakable to another.
- The platform scales from a single small school to large multi-branch school networks without architectural rework.

---

## 4. Product Goals

1. Provide a single source of truth for all school data (students, staff, academics, attendance, finance, communication).
2. Eliminate reliance on disconnected spreadsheets, paper records, and ad hoc tools.
3. Enable schools to operate core administrative and academic workflows entirely within the platform.
4. Support multiple schools and multiple branches per school on one shared, secure, multi-tenant platform.
5. Deliver a mobile-first experience, since the majority of end users (parents, teachers, staff) primarily use mobile devices, including in variable-connectivity conditions.
6. Provide an API-first foundation so the platform can support web, mobile, and future integrations without redesign.
7. Maintain enterprise-grade security and strict tenant isolation as non-negotiable product properties.
8. Ship the product in controlled, fully-tested phases rather than as a single monolithic release.

---

## 5. Business Objectives

- Establish School OS as a commercially viable, subscription-based SaaS product.
- Support a business model where a platform operator (Super Admin) onboards multiple paying school customers (tenants).
- Reduce operational overhead for schools, making the platform valuable enough to justify recurring subscription revenue.
- Build a foundation that supports future monetization expansion (add-on modules, premium features, multi-branch pricing tiers) without re-architecting the core system.
- Ensure the platform is credible and trustworthy enough for schools to migrate sensitive student, staff, and financial data onto it.
- Minimize customer churn through reliability, data safety, and consistent product quality across every release phase.

---

## 6. Subscription & Commercial Model Philosophy

This section defines the conceptual commercial model that the architecture must support. It does not define pricing, billing implementation, or payment mechanics — those belong to future implementation-phase documentation.

- Each School (tenant) holds exactly one subscription relationship with the platform, regardless of how many Branches it operates.
- Subscription state (e.g., trial, active, suspended, cancelled) is a tenant-level property and must be enforceable centrally by the Super Admin layer.
- The architecture must anticipate multiple subscription tiers (e.g., differing by number of branches, users, or enabled modules) without requiring schema or API redesign — tiering is a configuration concern, not a structural one.
- Loss of active subscription status must be able to restrict platform access for a tenant without deleting or corrupting that tenant's data.
- Billing and payment processing implementation details are explicitly out of scope for this handbook and will be governed by a dedicated future document if and when approved.

---

## 7. Target Customers

School OS is designed to serve:

- **Independent private schools** seeking to digitize and unify their operations.
- **School groups / school chains** operating multiple branches under one management umbrella.
- **Educational networks or trusts** that oversee several independently branded schools.
- **Platform operators** (potentially the product owner or a reseller) who onboard, configure, and support multiple school customers as tenants on the platform.

Primary end users within each customer organization include: School Owners/Directors, Administrators, Principals/Branch Heads, Teachers, Non-teaching Staff, Students, and Parents/Guardians.

---

## 8. Multi-Tenant SaaS Philosophy

School OS is built as a **strict multi-tenant SaaS platform**. This is a foundational, non-negotiable architectural philosophy that governs every layer of the system — database, API, business logic, and UI.

Core principles:

- **One platform, many schools.** A single deployment of School OS serves many independent School organizations, and the **School is the sole tenant boundary in the system** (see Section 2 Glossary). No other entity — Branch, Module, or User — constitutes a tenant boundary.
- **One school, many branches.** A School may operate multiple physical or administrative Branches, each with its own staff and students, but all Branches share the same tenant identity, subscription, and top-level data boundary as their parent School.
- **Absolute tenant isolation.** Data belonging to one School must never be visible, queryable, or reachable by another School, under any circumstance, including bugs, misconfiguration, or shared infrastructure failures.
- **Defined intra-tenant (branch-level) separation.** Within a single School, Branch-level data separation is an *operational scoping rule*, not a security tenant boundary: by default, a Branch's day-to-day records (rosters, attendance, staff assignments) are scoped to that Branch, while School-level roles (Owner, School Administrator) retain cross-branch visibility within their own School. Exact scoping rules per entity are defined in `03_DATABASE_ARCHITECTURE.md`.
- **Centralized platform governance, decentralized school operation.** The Super Admin layer governs the platform as a whole (onboarding, billing, platform health), while each School governs its own internal operations independently within the boundaries the platform provides.
- **Tenant context is mandatory everywhere.** Every business entity, query, API call, and UI view must operate within an explicit tenant (School) context, and where relevant, a Branch context.

This philosophy directly informs the database, API, and security architecture documents that follow this handbook, and must not be reinterpreted or diluted at implementation time.

---

## 9. Super Admin Responsibilities

The Super Admin represents the platform operator layer and sits above all schools. Responsibilities include:

- Onboarding new schools (tenants) onto the platform.
- Managing school subscription status (active, suspended, trial, cancelled).
- Monitoring platform-wide health, usage, and performance.
- Managing platform-level configuration and global settings that apply across all tenants.
- Enforcing platform-wide security and compliance policies.
- Providing platform-level support and issue escalation paths.
- Having controlled, auditable visibility into tenant metadata for support and billing purposes — without violating school-level data isolation for sensitive academic, personal, or financial records except where explicitly required, logged, and governed by policy defined in `09_SECURITY_GUIDE.md`.

There is exactly **one Super Admin layer** for the entire platform, distinct from any individual school's administrative roles.

---

## 10. School Responsibilities

Each School (organization/tenant) is responsible for its own operational domain, including:

- Managing its own branches, staff, and students.
- Configuring school-specific settings (academic calendar, grading structure, policies) within the boundaries the platform allows.
- Assigning internal roles and permissions to its own staff, within the fixed set of Roles and Permission boundaries defined by the platform (see Section 2 Glossary).
- Managing its own academic, administrative, and communication workflows.
- Ensuring its own users (staff, parents, students) are properly onboarded and offboarded.
- Maintaining the accuracy of the data it enters into the platform.

A School operates independently of other Schools on the platform and has no visibility into other tenants.

---

## 11. Branch Responsibilities

Where a School operates multiple Branches, each Branch is responsible for:

- Managing its own local staff and students within the School's overall organizational structure.
- Executing day-to-day academic and administrative operations specific to that branch.
- Reporting operational data upward within the School's own hierarchy (not across schools).

Branches share the same School (tenant) identity and subscription. By default, operational records that are naturally local to a branch (class rosters, attendance, branch staff assignments) are scoped to that Branch and are not visible to other Branches of the same School by default; School-level roles retain cross-branch visibility within their own School. The definitive, entity-by-entity scoping rules are defined in `03_DATABASE_ARCHITECTURE.md` and take precedence over this general statement.

---

## 12. User Types

The platform recognizes the following categories of users, governed by role-based access control:

1. **Super Admin** — Platform operator level, oversees all schools.
2. **School Owner / Director** — Highest authority within a single school tenant.
3. **School Administrator** — Manages school-wide configuration and operations.
4. **Branch Head / Principal** — Manages operations for a specific branch.
5. **Teacher / Academic Staff** — Delivers academic content, manages classes, attendance, and grading.
6. **Non-Teaching Staff** — Supports administrative, operational, or support functions.
7. **Student** — Consumes academic content, views personal records and schedules.
8. **Parent / Guardian** — Monitors their child/children's academic and administrative information.

Each user type is scoped to the appropriate tenant and, where applicable, branch context, with permissions enforced at the API layer as defined in `04_API_STANDARDS.md`.

**Roles versus Permissions:** The eight User Types above are fixed **Roles**. The specific **Permissions** granted within a Role (e.g., which record types a Non-Teaching Staff member may edit) are configurable within limits, but the Roles themselves are not extensible by individual Schools without a formal handbook amendment. This distinction is binding on all future RBAC design in `04_API_STANDARDS.md` and `09_SECURITY_GUIDE.md`.

---

## 13. Product Scope

### 13.1 In Scope

- Multi-tenant platform administration (Super Admin layer).
- School and branch onboarding and configuration.
- User management and role-based access control across all user types.
- Core academic management (classes, sections, subjects, timetables, attendance, grading/assessment).
- Student information management.
- Staff information management.
- Parent/guardian access to their children's academic and administrative information.
- Core administrative operations relevant to day-to-day school functioning.
- Communication features connecting school, staff, students, and parents.
- Mobile-first responsive experience across all user-facing surfaces.
- API-first backend supporting web and mobile clients uniformly.
- Foundational financial/fee-related record-keeping as it pertains to core school operations (scope and depth to be governed by the Phase Development Plan).

### 13.2 Out of Scope (for the foundational platform, unless explicitly added later via approved handbook amendment)

- Building custom, one-off features for a single school that do not generalize to the platform.
- Non-education-sector functionality unrelated to school operations.
- Direct database access for any client application (strictly prohibited under the API-First Philosophy).
- Any feature, integration, or module not documented in this handbook or its companion architecture documents.
- Speculative features not tied to a documented business objective or approved phase.
- Payment gateway and billing implementation specifics (see Section 6).
- Third-party integrations not explicitly documented and approved.

Any expansion of scope must be proposed, documented, and explicitly approved before implementation, per the Decision Log process (`14_DECISION_LOG.md`).

---

## 14. Business Modules

School OS is organized around the following core business modules, each of which is built out progressively according to `07_PHASE_DEVELOPMENT_PLAN.md`:

- **Platform Administration Module** (Super Admin: tenant onboarding, subscription, platform monitoring)
- **School & Branch Management Module**
- **User & Role Management Module**
- **Student Information Module**
- **Staff Information Module**
- **Academic Management Module** (classes, sections, subjects, timetables)
- **Attendance Module**
- **Assessment & Grading Module**
- **Communication Module** (announcements, messaging, notifications)
- **Fee & Finance Module** (core financial record-keeping)
- **Reporting & Analytics Module**

Each module must be implemented as a complete, production-ready unit — including database design, API layer, frontend, validation, permissions, testing, and documentation — before the next module or phase begins, per the Development Rules. A single Phase (per `07_PHASE_DEVELOPMENT_PLAN.md`) may deliver one or more Modules, but a Module is never partially delivered across non-adjacent phases (see Section 2 Glossary).

---

## 15. Product Principles

### 15.1 Mobile-First Philosophy

The majority of School OS end users — parents, teachers, and often students — will access the platform primarily via mobile devices, sometimes under inconsistent network conditions. Therefore:

- All user-facing interfaces must be designed for mobile screens first, then progressively enhanced for tablet and desktop.
- No feature may be designed in a way that only works acceptably on desktop.
- Performance, layout, and interaction patterns must be validated on mobile before being considered complete.
- Interfaces must degrade gracefully (clear loading, error, and retry states) under slow or unstable network conditions rather than failing silently.

### 15.2 API-First Philosophy

- The platform backend is built as a set of well-defined REST APIs before any frontend consumes them.
- Frontend applications (web or mobile) must **never** access the database directly.
- Every feature, without exception, must be exposed and consumed through an API, ensuring consistency, security, and reusability across current and future client applications.

### 15.3 Security Philosophy

- Security is a foundational requirement, not an afterthought or a later phase.
- Strict tenant isolation must be enforced at the database, API, and application layers simultaneously (defense in depth).
- Authentication and authorization must be verified on every API request using the authenticated user's context.
- The principle of least privilege governs all role and permission design.
- Sensitive data (personal, academic, financial) must be protected in line with the practices defined in `09_SECURITY_GUIDE.md`.

### 15.4 Performance Philosophy

- The platform must remain responsive under multi-tenant load, where many schools operate concurrently on shared infrastructure.
- Performance must be considered at design time (query design, indexing, pagination, caching strategy) rather than retrofitted after problems appear.
- No feature is considered complete until it meets the performance expectations defined in the relevant technical handbook sections.

### 15.5 Scalability Philosophy

- The architecture must support growth from a single school to many schools, and from a single branch to many branches, without requiring structural redesign.
- Multi-tenancy, data partitioning, and resource usage must be designed with horizontal growth in mind from the outset.

### 15.6 UI/UX Philosophy

- The interface must be simple, consistent, and usable by non-technical users, including staff and parents with limited technical proficiency.
- A single, consistent design system (`05_UI_UX_DESIGN_SYSTEM.md`) governs all visual and interaction decisions — no ad hoc UI patterns.
- Accessibility is a first-class requirement, not optional polish.

### 15.7 Coding Philosophy

- Code must be clean, readable, and maintainable, favoring clarity over cleverness.
- Reusable components and shared logic are preferred over duplicated implementations.
- All coding activity must follow `11_CODING_STANDARDS.md` and `06_DEVELOPMENT_RULES.md` without exception.

### 15.8 Development Philosophy

- Development proceeds strictly phase by phase, as defined in `07_PHASE_DEVELOPMENT_PLAN.md`.
- No phase begins until the prior phase is fully complete, tested, and approved.
- Every phase must deliver a fully working vertical slice (database, API, frontend, validation, permissions, testing, documentation) rather than partial, disconnected pieces.

---

## 16. Quality Standards

- Production-quality code only — no throwaway prototypes shipped as final deliverables.
- All features must be tested according to `10_TESTING_GUIDE.md` before being considered complete.
- All APIs must conform to `04_API_STANDARDS.md`.
- All UI must conform to `05_UI_UX_DESIGN_SYSTEM.md`.
- All database changes must conform to `03_DATABASE_ARCHITECTURE.md`.
- No feature is "done" until it is functionally correct, secure, performant, accessible, and documented.

---

## 17. Non-Functional Requirements

- **Availability:** The platform must be architected for high availability appropriate to a commercial SaaS product serving multiple paying tenants.
- **Security:** Tenant isolation, authentication, and authorization are mandatory at all times, with no exceptions for convenience or development speed.
- **Scalability:** The system must support a growing number of tenants, branches, and users without architectural rework.
- **Maintainability:** Code, database schema, and APIs must remain understandable and extensible by future team members and AI coding assistants alike.
- **Portability:** Architecture decisions should avoid unnecessary vendor lock-in where reasonably possible, without compromising the agreed technical stack.
- **Observability:** The platform must support monitoring, logging, and diagnosis of issues across a multi-tenant environment, with logs and metrics attributable to a specific tenant without exposing one tenant's data to another.
- **Compliance-readiness:** Handling of student, staff, and parent personal data must be designed with data protection and privacy best practices in mind (data minimization, access control, auditability), independent of any single jurisdiction's specific regulatory regime, so the platform can be adapted to applicable regional requirements without structural rework.
- **Data Recoverability:** Tenant data must be protected against loss through backup and recovery practices appropriate to a commercial SaaS product; recovery procedures are detailed in `08_DEPLOYMENT_GUIDE.md`.

---

## 18. Assumptions & Constraints

- This handbook assumes a single-region or multi-region cloud deployment model appropriate to the eventual technical stack; specific infrastructure choices are governed by `08_DEPLOYMENT_GUIDE.md`, not this document.
- This handbook assumes English-first documentation and interfaces for the foundational release; localization/internationalization, if required, is a future expansion item (Section 19) and not part of the current scope.
- This handbook assumes schools have at least basic internet connectivity for staff/admin functions; full offline-first operation is not a foundational requirement unless explicitly added via handbook amendment.
- All monetary, legal, and regulatory specifics are intentionally excluded from this document and must be addressed in dedicated future documentation, approved through the same governance process as this handbook.

---

## 19. Future Expansion Strategy

While the current handbook defines the foundational scope, School OS is designed so that future expansion can occur without breaking existing architecture:

- New business modules (e.g., transport management, library management, hostel management, advanced analytics) can be added as independent modules built on the same multi-tenant foundation.
- New subscription tiers or add-on pricing can be layered onto the existing School/Branch model.
- Additional client applications (e.g., dedicated mobile apps) can be added because the platform is API-first by design.
- Integrations with third-party systems (payment gateways, communication providers, etc.) can be introduced as bounded, well-defined API integrations rather than core architecture changes.
- Localization/internationalization and offline-first capabilities may be introduced as explicitly scoped future initiatives.

Any future expansion must go through the same handbook-first, approval-gated process used to establish this foundational version — no expansion bypasses `00_PROJECT_RULES.md` or the Decision Log process.

---

## 20. Project Success Criteria

The School OS project is considered successful when:

1. A new school can be onboarded onto the platform and made fully operational using only documented, repeatable processes.
2. Tenant data isolation is provably correct and holds under testing and real-world usage.
3. Core academic and administrative workflows (student management, staff management, attendance, grading, communication) are fully functional, tested, and in production use.
4. The platform performs reliably under multi-tenant, mobile-first usage patterns, including on constrained networks.
5. Each development phase has been completed, tested, and approved according to `07_PHASE_DEVELOPMENT_PLAN.md`.
6. The platform is commercially viable as a subscription SaaS product serving multiple paying school customers.
7. The system can scale to additional schools, branches, and future modules without requiring a fundamental architectural rewrite.

---

**End of 01_MASTER_HANDBOOK.md**
