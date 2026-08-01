# 02_SYSTEM_ARCHITECTURE.md
## School OS — System Architecture

**Document Status:** 🔒 LOCKED — Approved & Ratified as Permanent Project Constitution (Phase 0) — Revision 2 (Post Enterprise Architecture Self-Review). No further modification without explicit owner-approved revision request.
**Version:** 1.0
**Status:** LOCKED
**Architecture State:** APPROVED
**Document Owner:** Chief Enterprise Software Architect
**Authority:** This document implements the architectural philosophy defined in `01_MASTER_HANDBOOK.md` (LOCKED). Wherever a conflict appears to exist, `01_MASTER_HANDBOOK.md` takes precedence and this document must be corrected.
**Scope Note:** This document defines architecture only — no SQL, no API contracts, no application code. Database schema details belong to `03_DATABASE_ARCHITECTURE.md`; API contracts belong to `04_API_STANDARDS.md`.

---

## 1. Purpose of This Document

This document defines the complete technical system architecture of School OS: how components are structured, how they communicate, how tenants are isolated, and how the system behaves under authentication, authorization, storage, notification, caching, logging, monitoring, deployment, scaling, and disaster recovery conditions. It is the single architectural reference for every engineering discipline working on the platform.

---

## 2. Architectural Principles (Inherited from Master Handbook)

- **Mobile-First** — every client experience is designed for mobile constraints first.
- **API-First** — no client ever touches the database directly; all access is via the backend API layer.
- **Multi-Tenant SaaS** — School is the sole tenant boundary; Branch is an intra-tenant scope (per `01_MASTER_HANDBOOK.md` Glossary).
- **Single Shared Database, Strict Isolation** — one PostgreSQL database serves all tenants, with isolation enforced at multiple layers (not by separate databases per school).
- **One Backend, Many Front Doors** — a single backend service layer serves all client surfaces (Public Website, Admin Portal, Teacher Portal, Parent Portal, Student Portal, future Mobile Apps) through the same API contracts.

---

## 3. High-Level Architecture Diagram

```
                                   ┌───────────────────────────────────────────┐
                                   │                 CLIENT LAYER               │
                                   │  (Mobile-First Web + Future Native Apps)   │
                                   │                                             │
                                   │  Public   Admin   Teacher  Parent  Student  │
                                   │  Website  Portal  Portal   Portal  Portal   │
                                   │                     Future Mobile Apps      │
                                   └───────────────────────┬─────────────────────┘
                                                            │  HTTPS (JSON/REST)
                                                            ▼
                                   ┌───────────────────────────────────────────┐
                                   │              EDGE / API GATEWAY            │
                                   │  TLS termination · Rate limiting           │
                                   │  Request routing · Basic WAF               │
                                   └───────────────────────┬─────────────────────┘
                                                            ▼
                     ┌───────────────────────────────────────────────────────────────┐
                     │                     APPLICATION / BACKEND LAYER                │
                     │                                                                 │
                     │  ┌───────────────┐  ┌───────────────┐  ┌────────────────────┐  │
                     │  │ Auth Service  │  │ Core API      │  │ Notification        │  │
                     │  │ (AuthN/AuthZ) │  │ Service Layer │  │ Service              │  │
                     │  └───────────────┘  └───────────────┘  └────────────────────┘  │
                     │  ┌───────────────┐  ┌───────────────┐  ┌────────────────────┐  │
                     │  │ Tenant Context│  │ Background Job│  │ File / Media        │  │
                     │  │ Middleware    │  │ Workers       │  │ Service              │  │
                     │  └───────────────┘  └───────────────┘  └────────────────────┘  │
                     └──────┬───────────────────┬───────────────────┬──────────────────┘
                             │                   │                   │
                             ▼                   ▼                   ▼
                 ┌────────────────────┐ ┌────────────────┐ ┌─────────────────────┐
                 │   PostgreSQL        │ │  Cache Layer   │ │  Object / File       │
                 │   (Single DB,       │ │  (in-memory)   │ │  Storage             │
                 │   Tenant-Isolated)  │ │                │ │  (documents, media)  │
                 └────────────────────┘ └────────────────┘ └─────────────────────┘
                             │
                             ▼
                 ┌────────────────────────────────────────┐
                 │  Logging · Monitoring · Alerting Stack  │
                 └────────────────────────────────────────┘
```

All client surfaces are peers at the API boundary — the Admin Portal is not architecturally privileged over the Parent Portal; privilege is enforced entirely through authenticated user role and tenant context, not through which client is used.

---

## 4. Major Components & Responsibilities

### 4.1 Client Layer
- **Public Website** — marketing/informational surface, unauthenticated, used for school discovery and lead capture into the onboarding flow. Where the Public Website initiates a new-school signup/inquiry, that submission is handled by the Platform Administration Module as a Super-Admin-governed onboarding request — the Public Website never creates a tenant directly; it only submits a request into a process the Super Admin controls.
- **Admin Portal** — used by Super Admin, School Owner/Director, School Administrator, Branch Head.
- **Teacher Portal** — used by Teachers/Academic Staff.
- **Parent Portal** — used by Parents/Guardians.
- **Student Portal** — used by Students.
- **Future Mobile Apps** — native/hybrid clients consuming the exact same API contracts as the web portals; no parallel or divergent API surface is created for mobile.

Responsibility: presentation and interaction only. No client contains business logic, tenant-isolation logic, or direct data-store access.

### 4.2 Edge / API Gateway
Single entry point for all client traffic. Responsible for:
- TLS termination.
- Coarse-grained rate limiting and abuse protection, applied **per-tenant as well as globally**, so that high traffic from one School can never degrade service for other Schools sharing the platform (multi-tenant fairness).
- Routing requests to the appropriate backend service.
- Rejecting malformed requests before they reach application logic.

### 4.3 Auth Service (Authentication & Authorization)
- Issues and validates identity tokens for all user types.
- Resolves the authenticated user's tenant (School) and, where applicable, Branch context.
- Provides the authorization decision primitives consumed by the Core API layer (role check, permission check, tenant-match check).

### 4.4 Tenant Context Middleware
- A mandatory request-processing stage that runs before any business logic executes.
- Attaches the resolved tenant (School) and Branch context to every request.
- Any request that cannot be resolved to a valid, active tenant context is rejected before reaching business logic — there is no "tenant-less" request path for authenticated operations.

### 4.5 Core API Service Layer
- Implements all business modules defined in `01_MASTER_HANDBOOK.md` Section 14 (Student, Staff, Academic, Attendance, Assessment, Communication, Fee, Reporting, Platform Administration, School & Branch Management).
- Every operation executes within the tenant context established by the Tenant Context Middleware.
- Exposes only the interfaces defined in `04_API_STANDARDS.md`; never exposes direct data-store access to clients.

### 4.6 Background Job Workers
- Executes asynchronous, deferred, or scheduled work: notification dispatch, report generation, bulk data operations, scheduled academic-calendar transitions.
- Runs within the same tenant-isolation guarantees as synchronous requests — a background job always carries an explicit tenant context and never operates cross-tenant implicitly.
- Every job is designed to be safely retryable (idempotent) — a retried job must never result in duplicated side effects (e.g., a duplicate notification or duplicate financial record) even if executed more than once.

### 4.7 Notification Service
- Central dispatcher for all outbound communication (in-app, email, SMS, push — channel specifics are a future implementation decision, not fixed here).
- Decoupled from business modules via an internal event/notification request contract, so any module can trigger a notification without owning delivery logic.

### 4.8 File / Media Service
- Single point of control for all file uploads, downloads, and storage references (documents, media, profile images, etc.).
- Enforces tenant-scoped storage paths and access control on every file operation; no file is ever addressable without an authorization check tied to tenant and role.

### 4.9 PostgreSQL (Single Database, Strict Tenant Isolation)
- One shared PostgreSQL database instance serves all tenants (per Master Handbook Section 8).
- Isolation is enforced structurally and at the query/access layer, detailed in `03_DATABASE_ARCHITECTURE.md`; this document defines the principle, not the mechanism.
- No tenant's data is ever placed in a separate physical database — isolation is a property of the access architecture, not physical separation, in order to support scalable, centrally-manageable multi-tenancy.

### 4.10 Cache Layer
- In-memory caching layer sitting in front of frequently-read, low-volatility data (see Section 12).
- All cache entries are tenant-scoped by key design; no cache key may resolve to data belonging to more than one tenant.

### 4.11 Logging, Monitoring & Alerting Stack
- Centralized collection of application logs, metrics, and alerts across all components, detailed in Sections 14–15.

---

## 5. Multi-Tenant Data Isolation Strategy (Architectural Principle)

- **Tenant boundary:** School (Organization), per `01_MASTER_HANDBOOK.md`.
- **Isolation enforcement is layered (defense in depth):**
  1. **Middleware layer** — every authenticated request is bound to a resolved tenant context before it reaches business logic.
  2. **Application layer** — every business-module operation requires and uses the tenant context; there is no code path that queries data without a tenant scope.
  3. **Database layer** — enforced through tenant-scoping mechanisms defined in `03_DATABASE_ARCHITECTURE.md` (e.g., row-level security policies), acting as a last line of defense even if application logic were to contain a defect.
- **Branch scoping** is a secondary, intra-tenant scope layered on top of tenant isolation, not a substitute for it (per Master Handbook Section 8).
- **Super Admin access** to tenant data is exceptional, controlled, auditable, and never a default/implicit path (per Master Handbook Section 9).

---

## 6. Request Flow

```
Client (any portal)
   │  1. HTTPS request with auth token
   ▼
Edge / API Gateway
   │  2. TLS termination, rate limiting, routing
   ▼
Auth Service
   │  3. Validate token → resolve user identity
   ▼
Tenant Context Middleware
   │  4. Resolve School (+ Branch) context for this user/request
   │     → Reject if no valid, active tenant context
   ▼
Core API Service Layer
   │  5. Authorization check (role + permission + tenant match)
   │  6. Execute business logic within tenant context
   ▼
PostgreSQL / Cache / File Service (as needed)
   │  7. Tenant-scoped data access
   ▼
Core API Service Layer
   │  8. Format standardized response (per 04_API_STANDARDS.md)
   ▼
Client
      9. Render response
```

Every request that reaches step 6 has already been authenticated, tenant-resolved, and authorized — business logic is never the first line of defense.

---

## 7. Authentication Flow

```
1. User submits credentials via any client portal.
2. Auth Service validates credentials against stored identity records.
3. On success, Auth Service issues a signed identity token containing:
      - user identity
      - user role
      - tenant (School) association
      - branch association (if applicable)
4. Token is returned to the client and attached to all subsequent requests.
5. On each request, Auth Service verifies token signature, expiry, and revocation status
   before Tenant Context Middleware resolves context.
6. Expired or invalid tokens are rejected uniformly across all portals — there is no
   portal-specific authentication bypass.
```

Session/token refresh, expiry duration, and storage mechanics are implementation details owned by `04_API_STANDARDS.md` and `09_SECURITY_GUIDE.md`; this document fixes only the architectural flow and its non-negotiable ordering (authenticate → resolve tenant → authorize).

---

## 8. Authorization Flow

```
1. Authenticated request arrives at Core API Service Layer with resolved tenant context.
2. Role check — does the user's Role (per 01_MASTER_HANDBOOK.md Section 12) permit this
   category of operation at all?
3. Permission check — does the user's specific granted Permissions allow this exact action?
4. Tenant-match check — does the target resource belong to the user's own tenant
   (and, where applicable, branch)?
5. Only if all three checks pass does business logic execute.
6. Any failure at steps 2–4 results in a uniform, standardized denial response
   (per 04_API_STANDARDS.md) — no partial data leakage on partial authorization failure.
```

The Super Admin role follows the same flow but operates against platform-level resources rather than a single tenant's resources; Super Admin access into tenant-specific data still passes an explicit, auditable authorization check (per Master Handbook Section 9), never an implicit bypass.

---

## 9. API Flow (Client ↔ Backend Contract Pattern)

- All clients (including future Mobile Apps) consume the **same versioned REST API surface** — there is no separate "mobile API" or "admin-only API shape."
- API responses are standardized in structure (success/error envelope, pagination, error codes) as defined in `04_API_STANDARDS.md`.
- The API layer is the only permitted integration point for any client or future third-party integration — this enforces the API-First Philosophy structurally, not just as a guideline.
- Backward compatibility and versioning strategy are owned by `04_API_STANDARDS.md`; this document only fixes that the API is the single access path.

---

## 10. File Storage Architecture

- All uploaded files (documents, media, profile images, attachments) are handled exclusively through the File/Media Service — no client or module writes directly to storage.
- Storage is organized so that every stored object is addressable only within its owning tenant's (and where relevant, branch's) scope.
- File access requires the same authentication + tenant + authorization checks as any other API resource; a file URL is never a substitute for an access-control check.
- Large or bulk file operations are routed through Background Job Workers rather than blocking synchronous request handling.
- Storage architecture supports future migration between underlying storage providers without changing the File/Media Service's contract with the rest of the system (portability, per Master Handbook NFRs).

---

## 11. Notification Architecture

```
Business Module (e.g., Attendance, Fee, Communication)
   │  emits a notification request (event + tenant context + recipients)
   ▼
Notification Service
   │  resolves recipient preferences and applicable channel(s)
   ▼
Background Job Workers
   │  handle actual dispatch asynchronously
   ▼
Delivery Channels (in-app, email, SMS, push — channel selection is a
configuration/implementation concern, not fixed architecturally here)
```

- Notification triggering is decoupled from delivery — a business module never talks to a delivery channel directly.
- All notifications carry tenant context; cross-tenant notification delivery is architecturally impossible because the Notification Service only operates on tenant-scoped recipient data.
- Delivery failures are retried and logged through the standard Background Job and Logging infrastructure, not through ad hoc per-module retry logic.
- Retries are de-duplicated so a transient failure-and-retry never results in a recipient receiving the same notification twice (consistent with the idempotency principle in Section 4.6).

---

## 12. Caching Strategy

- **Purpose:** reduce database load for frequently-read, low-volatility data (e.g., school configuration, academic calendar, static reference data) — not used as a system of record.
- **Tenant-scoped keys:** every cache key is namespaced by tenant (and branch, where applicable); no cache key design may allow accidental cross-tenant reads.
- **Invalidation:** cache entries are invalidated on write to their underlying data, favoring correctness over staleness; the platform never trades tenant data correctness for cache performance.
- **Scope of use:** caching is applied selectively to read-heavy, low-change data; it is not used for real-time-sensitive data (e.g., live attendance state) without an explicit, documented exception.

---

## 13. Logging Strategy

- All backend components emit structured logs (not free-text) including, at minimum: timestamp, request ID, tenant ID (where applicable), user role, component name, and outcome.
- Logs never contain raw sensitive personal data (e.g., full financial details, passwords, tokens) in plaintext — only references/identifiers, per `09_SECURITY_GUIDE.md`.
- Every request is traceable end-to-end via a correlation/request ID across Edge Gateway → Auth Service → Core API → downstream services.
- Logs are centrally aggregated so that a tenant's issue can be diagnosed without granting engineers ambient access to other tenants' data.

---

## 14. Monitoring Strategy

- **System health monitoring:** uptime, error rates, latency per component (Gateway, Auth, Core API, Workers, Database, Cache, File Service).
- **Tenant-aware monitoring:** ability to observe usage and error patterns per tenant for support and platform-health purposes, without exposing one tenant's monitoring data to another.
- **Alerting:** threshold-based alerts for elevated error rates, latency degradation, authentication anomalies, and background job failures, routed to the platform operations function.
- **SLA-relevant metrics:** availability and performance metrics are tracked continuously to support the Non-Functional Requirements defined in `01_MASTER_HANDBOOK.md` Section 17.

---

## 15. Deployment Architecture

```
              ┌───────────────┐        ┌───────────────┐        ┌───────────────┐
              │  Development  │  ───▶  │    Staging     │  ───▶  │  Production    │
              │  Environment  │        │  Environment   │        │  Environment   │
              └───────────────┘        └───────────────┘        └───────────────┘
                     │                        │                        │
              Feature validation      Pre-release validation    Live multi-tenant
              by engineers            against production-like    serving of all
                                       configuration               onboarded schools
```

- **Environment separation:** Development, Staging, and Production are strictly separate environments with separate data — production tenant data is never used in Development or Staging without explicit, approved anonymization procedures.
- **Promotion path:** code and configuration changes move Development → Staging → Production in that order; Production is never modified directly outside this path (detailed operational procedure owned by `08_DEPLOYMENT_GUIDE.md`).
- **Statelessness:** Core API and Auth Service instances are designed to be stateless and horizontally replicable; all durable state lives in PostgreSQL, the Cache Layer, or File Storage — never in-process memory of a single backend instance.
- **Single backend, multiple replicas:** the "one backend" principle (Master Handbook Section — API-First) refers to a single logical service and API contract, which may run as multiple horizontally-scaled instances behind the Edge/API Gateway.
- **Health checks:** every backend component exposes a readiness and liveness signal so the deployment platform can route traffic only to healthy instances and automatically replace unhealthy ones without manual intervention.

---

## 16. Resilience & Fault Tolerance

- **Timeouts everywhere:** every inter-component call (Core API → Database, Core API → Cache, Core API → File Service, Notification Service → delivery channel) has an explicit timeout; no component waits indefinitely on another.
- **Graceful degradation over total failure:** where feasible, a non-critical dependency failure (e.g., Cache Layer unavailable, Notification Service delayed) degrades that specific capability rather than failing the entire request — e.g., a cache miss falls back to the database rather than failing the request.
- **Isolation of failure blast radius:** a failure or slowdown affecting one tenant's workload (e.g., a very large bulk import) must not be able to degrade service for other tenants, reinforcing the per-tenant fairness principle in Section 4.2.
- **Fail-safe on ambiguity:** wherever an authorization or tenant-context resolution step cannot conclusively succeed, the system fails closed (denies/rejects) rather than failing open (allowing access) — this is a binding rule, not a default framework behavior to be assumed.

---

## 17. Scalability Strategy

- **Horizontal scaling of stateless services:** Core API, Auth Service, and Background Job Workers scale horizontally by adding instances behind the Gateway/queue, with no architectural ceiling tied to a specific number of tenants.
- **Database scalability path:** the single-PostgreSQL-database model is designed to scale vertically first (larger instance, read replicas for read-heavy workloads) and is architected so that future tenant-partitioning strategies (if ever required at very large scale) would not require an application-layer rewrite, only a data-layer evolution — this is a forward-looking option, not a current requirement.
- **Connection management:** as tenant and instance count grows, database connections from horizontally-scaled Core API instances are managed through pooled connections rather than one-connection-per-request, so that scaling the number of stateless backend instances does not exhaust database connection capacity.
- **Cache-assisted scaling:** the Caching Strategy (Section 12) exists specifically to reduce database load as tenant count grows.
- **Asynchronous offloading:** any operation that is not required to complete synchronously (notifications, report generation, bulk imports) is offloaded to Background Job Workers to keep the synchronous request path fast and scalable.
- **Growth path alignment:** this strategy directly satisfies the Scalability Philosophy and Success Criteria defined in `01_MASTER_HANDBOOK.md` (growth from one school to many, one branch to many, without architectural rework).

---

## 18. Backup & Disaster Recovery Strategy

- **Database backups:** PostgreSQL is backed up on a regular, automated schedule sufficient to meet commercial SaaS recovery expectations; exact schedule, retention, and tooling are operational details owned by `08_DEPLOYMENT_GUIDE.md`.
- **File storage backups:** files/media stored via the File/Media Service are protected by the durability guarantees of the underlying storage layer plus periodic backup verification.
- **Recovery objectives:** the architecture is designed to support defined Recovery Point Objective (RPO) and Recovery Time Objective (RTO) targets appropriate to a commercial multi-tenant SaaS product; specific numeric targets are set in `08_DEPLOYMENT_GUIDE.md`, not fixed here.
- **Tenant-safe recovery:** because all tenants share one database, recovery procedures must be able to restore platform-wide state consistently — partial, single-tenant-only restoration is a special-case operational procedure, not the default recovery path, and must preserve referential and tenant-isolation integrity on restore.
- **Disaster recovery testing:** recovery procedures must be periodically validated (not just assumed to work), as part of platform operations.

---

## 19. Future AI Integration Points

The architecture reserves clear, bounded integration points for future AI-assisted capabilities, without requiring these to be built now:

- **Backend-mediated AI access only:** any future AI feature integrates through the Core API Service Layer (or a dedicated future AI Service sitting alongside it), never by giving a client or AI agent direct database or storage access — preserving the API-First and tenant-isolation principles.
- **Candidate future integration points:**
  - Academic insights/analytics assistance within the Reporting & Analytics Module.
  - Communication drafting assistance within the Communication Module.
  - Administrative automation assistance (e.g., scheduling support) within Academic Management.
  - AI-assisted coding/development workflows (as already used to help build the platform itself) — an engineering-process integration, not a product feature.
- **Tenant isolation applies to AI features identically to any other feature:** any future AI capability that reads or writes tenant data must pass through the same Tenant Context Middleware and Authorization Flow defined in Sections 4, 5, and 8 — no AI-specific bypass is permitted.
- These are reserved integration points, not committed roadmap items; activation of any of them requires a future handbook amendment per `01_MASTER_HANDBOOK.md` Section 19 (Future Expansion Strategy).

---

## 20. Explicit Non-Goals of This Architecture

- This document does not define database schema, tables, or SQL (`03_DATABASE_ARCHITECTURE.md`).
- This document does not define API endpoints, request/response contracts, or error codes (`04_API_STANDARDS.md`).
- This document does not define specific cloud vendor, infrastructure-as-code, or CI/CD tooling choices (`08_DEPLOYMENT_GUIDE.md`).
- This document does not define detailed security controls beyond architectural placement (`09_SECURITY_GUIDE.md`).
- This document does not define UI layout or visual design (`05_UI_UX_DESIGN_SYSTEM.md`).

---

**End of 02_SYSTEM_ARCHITECTURE.md**
