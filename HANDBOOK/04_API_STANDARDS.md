# 04_API_STANDARDS.md
## School OS — API Standards

**Document Status:** 🔒 LOCKED — Approved & Ratified as Permanent Project Constitution (Phase 0) — Revision 2 (Post Enterprise Self-Review). No further modification without explicit owner-approved revision request.
**Version:** 1.0
**Status:** LOCKED
**Architecture State:** APPROVED
**Document Owner:** Chief Enterprise Software Architect
**Authority:** This document implements `01_MASTER_HANDBOOK.md` (LOCKED), `02_SYSTEM_ARCHITECTURE.md` (LOCKED), and `03_DATABASE_ARCHITECTURE.md` (LOCKED). Where any apparent conflict exists, those documents take precedence and this document must be corrected to match them.
**Scope Note:** This document defines API **philosophy, standards, and conventions only**. It contains **no endpoint implementations, no controllers, no business logic, and no OpenAPI/Swagger specification**. Concrete endpoint definitions are a future, separate deliverable strictly bound by this document.

---

## 1. API Philosophy

- The API is the **only** access path into School OS data and business logic, per the API-First Philosophy in `01_MASTER_HANDBOOK.md` Section 15.2 and the API Flow defined in `02_SYSTEM_ARCHITECTURE.md` Section 9. No client — including future Mobile Apps — is ever granted an alternate or privileged access path.
- The API is **REST-based**, resource-oriented, and stateless: every request carries all the context needed to process it (identity token, tenant resolution inputs), and the server holds no client-specific session state between requests.
- The API is **one logical contract, many clients**: Public Website, Admin Portal, Teacher Portal, Parent Portal, Student Portal, and future Mobile Apps all consume the same versioned endpoints — there is no admin-only or mobile-only API shape (per `02_SYSTEM_ARCHITECTURE.md` Section 9).
- The API is **tenant-aware by construction**: every authenticated endpoint operates within the resolved School (and, where applicable, Branch) context established by the Tenant Context Middleware (`02_SYSTEM_ARCHITECTURE.md` Section 4.4); there is no endpoint that queries or mutates tenant-owned data without that context.
- The API is **predictable over clever**: consistent structure, consistent naming, and consistent error handling take priority over endpoint-specific shortcuts, so that any engineer or AI coding assistant can correctly predict how an undocumented-but-standard-shaped endpoint behaves.

---

## 2. API Versioning Strategy

- The API is versioned at the **URL path level** (e.g., a `v1` segment preceding all resource paths), making the active contract version explicit and unambiguous to every client and log entry.
- A version represents a **stable contract**: once published, a version's request/response shapes for existing endpoints are not broken. New, non-breaking additions (new optional fields, new endpoints) may be introduced within the same version.
- Breaking changes (removed fields, changed field meaning, changed required inputs) require a **new version**, never a silent in-place change to an existing version — this protects every client (including third-party integrations, per `01_MASTER_HANDBOOK.md` Section 19) from being broken without warning.
- Multiple versions may run concurrently for a bounded deprecation window (Section 26) so clients can migrate on a predictable schedule.

---

## 3. URL Naming Standards

- URLs are built from lowercase, hyphenated (`kebab-case`) path segments — never camelCase or snake_case in the URL itself.
- URLs describe **resources**, not actions (e.g., a collection of students, not a "get students" verb) — the HTTP method conveys the action (Section 5).
- Tenant and branch context is derived from the authenticated identity/token (per `02_SYSTEM_ARCHITECTURE.md` Sections 4.4 and 7), **not** embedded as a raw path segment (e.g., no `/schools/{id}/...` pattern for the acting user's own school) — this prevents any client from ever being able to construct a URL that "points at" another tenant's data. Explicit cross-resource paths (e.g., a nested resource under its logical parent) are permitted only where the parent is itself within the caller's own authorized tenant scope.
- Collection resources are plural nouns; a single resource within a collection is addressed by its identifier as a path segment beneath the plural collection name.

---

## 4. Resource Naming Standards

- Resource names map directly and consistently to the conceptual entities defined in `03_DATABASE_ARCHITECTURE.md` Section 3 — an API resource is never introduced without a corresponding, already-approved database entity or an explicitly reserved future one (e.g., the Reserved AI or Extended Services clusters).
- Resource names are nouns, never verbs (e.g., a resource representing attendance records, not an endpoint named after the action "mark attendance" — marking attendance is expressed as a state-changing request against the Attendance resource, per Section 5).
- Sub-resources are nested only when the child is conceptually inseparable from its parent within the Database Architecture's ownership model (e.g., a Section's Attendance records, per `03_DATABASE_ARCHITECTURE.md` Section 3.5); unrelated resources are never artificially nested for convenience.

---

## 5. HTTP Method Standards

- **GET** — retrieve a resource or collection; never mutates state; always safe to repeat.
- **POST** — create a new resource, or trigger a well-defined, non-idempotent business action that doesn't map cleanly to a resource state change.
- **PUT** — replace a resource's full state; used only when the client is expected to supply the complete resource representation.
- **PATCH** — apply a partial update to a resource; the standard method for typical edit operations, since most edits touch a subset of a resource's fields.
- **DELETE** — remove a resource; per `03_DATABASE_ARCHITECTURE.md` Section 2.6, this triggers the Soft Delete Strategy for business-significant entities by default — a DELETE request never silently produces a hard physical delete unless the entity is explicitly exempted in the Database Architecture.
- No endpoint repurposes a method against its documented meaning (e.g., using GET to mutate state) under any circumstance.

---

## 6. Request Standards

- All request bodies are JSON, UTF-8 encoded, with a declared `Content-Type` of `application/json` (file uploads are the sole exception, per Section 22).
- Request field names are `camelCase`, consistent across every endpoint — no endpoint uses a differing casing convention.
- Every authenticated request carries its identity token in a standard, consistent location (per Section 14), never in the request body.
- Requests never accept a client-supplied tenant, branch, user-identity, or audit-field value (e.g., "createdBy") that would override server-resolved context (`03_DATABASE_ARCHITECTURE.md` Section 2.7) — any such field present in a request body is ignored or rejected, never trusted.

---

## 7. Response Standards

- All responses are JSON, UTF-8 encoded, `camelCase` field names, mirroring Request Standards for consistency.
- Every response carries a standard HTTP status code that accurately reflects the outcome (Section 9), never a `200 OK` wrapping an internal failure state.
- Responses never leak internal implementation details (stack traces, raw database error text, internal file paths) — this is binding in every environment, including Development and Staging, per the Security Philosophy in `01_MASTER_HANDBOOK.md` Section 15.3.

---

## 8. Standard Success Response Format

- Every successful response is wrapped in a consistent envelope containing, at minimum: a success indicator, the requested data (object for a single resource, array for a collection), and — for collection endpoints — pagination metadata (Section 10).
- The envelope shape is identical across every endpoint and every client surface; a Teacher Portal list endpoint and an Admin Portal list endpoint return data in the same structural envelope, differing only in the resource-specific data itself, consistent with the "one contract, many clients" principle (Section 1).

---

## 9. Standard Error Response Format

- Every error response is wrapped in a consistent envelope containing, at minimum: a failure indicator, a stable machine-readable error code (Section 30), a human-readable message, and — where applicable — field-level validation detail (Section 21).
- HTTP status codes are used consistently and meaningfully:
  - `400`-class codes for client-caused errors (validation failure, malformed request).
  - `401` for missing/invalid authentication.
  - `403` for authenticated-but-unauthorized requests (role, permission, or tenant-mismatch denial, per `02_SYSTEM_ARCHITECTURE.md` Section 8).
  - `404` for a resource that doesn't exist **or that exists outside the caller's tenant scope** — a cross-tenant existence check must never be distinguishable from a true not-found, so that a caller can never use response differences to probe for the existence of another tenant's data.
  - `409` for conflicting-state errors (e.g., duplicate enrollment).
  - `429` for rate-limit rejections (Section 19).
  - `500`-class codes for unexpected server-side failures, always logged and alerted on (Section 29) and never exposing internal detail to the client.

---

## 10. Pagination Standards

- Every collection-returning endpoint is paginated by default — no endpoint returns an entire table's contents in one response, consistent with `03_DATABASE_ARCHITECTURE.md` Section 6.4.
- Pagination uses a consistent parameter and response-metadata shape across every endpoint (e.g., page/limit or cursor-based — the exact mechanism is fixed once at schema-definition time and applied uniformly, never chosen ad hoc per endpoint).
- A sensible default page size and a maximum enforceable page size are fixed platform-wide; a client cannot request an unbounded page size that would defeat the purpose of pagination.

---

## 11. Filtering Standards

- Filterable fields are explicitly whitelisted per resource — a client can never filter on an arbitrary internal field not intentionally exposed.
- Filter parameters use a consistent naming and syntax pattern across every endpoint, so filtering behaves predictably regardless of which resource is being queried.
- Every filter is applied **within** the caller's tenant (and, where applicable, branch) scope — filtering is a narrowing operation only; it can never be used to widen visibility beyond what Section 15 authorization already permits.

---

## 12. Sorting Standards

- Sortable fields are explicitly whitelisted per resource, following the same rationale as Filtering Standards.
- Sort parameters use a single, consistent syntax across every endpoint (field name plus direction), with a documented default sort applied when the client specifies none.

---

## 13. Search Standards

- Search operates only across fields explicitly designated as searchable for a given resource, and only within the caller's authorized tenant/branch scope — search is never a backdoor to broader visibility than direct filtering would allow.
- Search behavior (exact-match vs. partial-match semantics) is documented consistently per searchable field so client behavior is predictable.
- Search endpoints remain subject to the same pagination (Section 10) and rate-limiting (Section 19) standards as any other collection endpoint.

---

## 14. Authentication Standards

- Every non-public endpoint requires a valid, verified identity token, per the Authentication Flow defined in `02_SYSTEM_ARCHITECTURE.md` Section 7.
- Authentication is verified before any tenant-context resolution or business logic executes, per the fixed ordering in `02_SYSTEM_ARCHITECTURE.md` Section 6.
- Public, unauthenticated endpoints (e.g., Public Website content, the onboarding-inquiry submission path per `03_DATABASE_ARCHITECTURE.md` Section 3.9) are explicitly and individually designated as such — an endpoint is authenticated by default, and public access is always an intentional, documented exception, never an oversight.

---

## 15. Authorization Standards

- Every authenticated endpoint enforces the three-step Authorization Flow defined in `02_SYSTEM_ARCHITECTURE.md` Section 8: Role check → Permission check → Tenant-match check, in that fixed order, before business logic executes.
- Authorization decisions are always made server-side using the token-resolved identity and role; a client-supplied role, permission, or tenant claim in a request is never trusted (consistent with Section 6).
- Denial responses are uniform (Section 9) regardless of *why* authorization failed, preventing a client from distinguishing "wrong role" from "wrong tenant" from "resource doesn't exist" through response inspection alone.

---

## 16. Token Strategy

- Identity tokens are signed, short-lived, and carry the minimum claims necessary to support the Authentication and Authorization Flows (user identity, role, tenant/branch association), per `02_SYSTEM_ARCHITECTURE.md` Section 7.
- Tokens are never stored in a way that exposes them to unnecessary client-side risk; the exact storage mechanism per client type (web vs. future mobile) is a client-implementation detail governed by `09_SECURITY_GUIDE.md`, not fixed in this document.
- Token validity is always re-verified server-side on every request; a token is never trusted purely on the basis of having been valid at an earlier point in the session.

---

## 17. Refresh Token Strategy

- Long-lived sessions are supported through a separate refresh token, distinct from the short-lived identity token described in Section 16, so that a compromised short-lived token has a bounded window of usefulness.
- Refresh tokens are single-purpose (obtaining a new identity token) and are never accepted directly as authentication for business-logic endpoints.
- Refresh tokens are revocable — a platform-level or School-level action (e.g., forced logout, account suspension) must be able to invalidate outstanding refresh tokens, consistent with the Super Admin's subscription-suspension capability in `01_MASTER_HANDBOOK.md` Section 9.
- Refresh token rotation and exact expiry windows are implementation parameters governed by `09_SECURITY_GUIDE.md`; this document fixes only the architectural separation between identity and refresh tokens.

## 18. API Security Standards

- All traffic is encrypted in transit (TLS), consistent with `02_SYSTEM_ARCHITECTURE.md` Section 4.2 (Edge/API Gateway TLS termination).
- Every request passes through the layered defense described in `02_SYSTEM_ARCHITECTURE.md` Sections 5–8 (Auth → Tenant Context → Authorization) before reaching business logic — no endpoint is permitted to skip a layer for convenience.
- Sensitive fields (e.g., financial detail, personal identifiers) are never returned in a response beyond what the requesting role's permission set requires — over-fetching entire records and filtering client-side is not a substitute for server-side field-level restriction.
- Detailed security controls (secrets management, encryption-at-rest, penetration-testing posture, vulnerability management) are owned by `09_SECURITY_GUIDE.md`; this document fixes only the API-surface-level security requirements above.

---

## 19. Rate Limiting Philosophy

- Rate limiting is applied at both the global level and the **per-tenant level**, consistent with the multi-tenant fairness principle in `02_SYSTEM_ARCHITECTURE.md` Section 4.2 — no single School's traffic can degrade API availability for other Schools.
- Rate limits are also applied per-authenticated-user within a tenant, to prevent a single compromised or misbehaving account from exhausting that tenant's own allotment unnecessarily.
- Rate-limit rejections return the standard `429` response (Section 9) with enough information for a well-behaved client to back off and retry, without exposing internal capacity/threshold details that could aid abuse.

---

## 20. Idempotency Standards

- All `GET`, `PUT`, and `DELETE` requests are idempotent by construction (repeating them produces the same end-state as issuing them once), consistent with standard HTTP method semantics (Section 5).
- State-changing `POST` requests that represent a business action with real-world consequence (e.g., recording a Payment, per `03_DATABASE_ARCHITECTURE.md` Section 3.6) support an idempotency key mechanism, so a retried request (e.g., after a network timeout) cannot produce a duplicate side effect — directly extending the idempotency principle already established for Background Jobs and Notifications in `02_SYSTEM_ARCHITECTURE.md` Sections 4.6 and 11 to the API surface itself.
- Idempotency keys are scoped per tenant and per endpoint, never globally, to avoid any cross-tenant interference.

---

## 21. Validation Standards

- Every request is validated at the API layer before reaching business logic, consistent with the Validation Philosophy in `03_DATABASE_ARCHITECTURE.md` Section 7.4 — the API layer is the first line of defense, with database constraints as the final, authoritative backstop.
- Validation errors are returned using the Standard Error Response Format (Section 9), with field-level detail sufficient for a client to correct the request without guessing.
- Validation rules are centrally defined per resource and reused across every endpoint that accepts that resource shape (e.g., the same Student-creation validation rules apply whether invoked from the Admin Portal or a future Mobile App), never duplicated and allowed to drift between call sites.

---

## 22. File Upload Standards

- File uploads are handled exclusively through the File/Media Service access path defined in `02_SYSTEM_ARCHITECTURE.md` Section 10 — no endpoint accepts raw file bytes as part of a standard JSON resource payload.
- Upload endpoints use the appropriate multipart/binary content type, distinct from the `application/json` standard in Section 6, and are the sole documented exception to that rule.
- Every uploaded file is subject to the same authentication, tenant-context, and authorization checks as any other resource (Sections 14–15) before it is accepted or made retrievable — an upload is never accepted "first, validated later."
- File size and type restrictions are enforced at the API layer before the file reaches storage, consistent with the resilience principle of failing fast rather than passing invalid input downstream.

---

## 23. Notification API Standards

- Business modules trigger notifications by raising a Notification Event through a standard internal contract, per the decoupled Notification Architecture in `02_SYSTEM_ARCHITECTURE.md` Section 11 — individual business endpoints never call a delivery channel (email/SMS/push) directly.
- Client-facing notification endpoints (e.g., listing a User's in-app notifications, marking one read) follow the same resource, pagination, and authorization standards as any other collection endpoint in this document — notifications are not a special case architecturally.
- Notification delivery status (sent, delivered, failed) is queryable through the API for administrative roles, consistent with the audit-ability expectations in Section 24, but is never exposed in a way that reveals another tenant's delivery data.

---

## 24. Audit Logging Standards

- Every state-changing request (`POST`, `PUT`, `PATCH`, `DELETE`) that touches a business-significant entity generates an Audit Log Entry, consistent with `03_DATABASE_ARCHITECTURE.md` Section 3.11 and Section 2.7 — audit logging is enforced at the API layer as the consistent point of capture, not left to individual business-logic implementations to remember.
- Audit entries capture, at minimum: who (resolved identity), what (resource and action), when, and the tenant/branch context — mirroring the Logging Strategy in `02_SYSTEM_ARCHITECTURE.md` Section 13.
- Audit log data is never returned inline within ordinary business responses; it is retrieved through its own dedicated, permission-gated endpoints, consistent with the principle that sensitive operational data is not over-exposed (Section 18).

---

## 25. API Documentation Standards

- Every endpoint is documented with: its resource, supported methods, request shape, response shape (success and error), required role/permission, and pagination/filtering/sorting support where applicable — mirroring the standards fixed in this document so documentation is a direct reflection of enforced behavior, not aspirational text.
- Documentation is versioned alongside the API itself (Section 2); a deprecated version's documentation remains available for the duration of its deprecation window (Section 26).
- This document (`04_API_STANDARDS.md`) is the authoritative source of *standards*; per-endpoint documentation is a future, separate deliverable that must conform to it — this document does not itself constitute that endpoint-level documentation (consistent with the Scope Note).

---

## 26. API Deprecation Strategy

- No endpoint or API version is removed without a formal, communicated deprecation period — breaking a client without notice is never an acceptable operational outcome for a commercial SaaS product (`01_MASTER_HANDBOOK.md` Section 5, churn-minimization objective).
- Deprecated endpoints/versions remain fully functional (not degraded) throughout the deprecation window, clearly flagged as deprecated in documentation and, where technically feasible, in response metadata.
- The length of a deprecation window is an operational parameter set at the time deprecation is announced, informed by real client/version usage data (Section 27), not fixed as a single global constant in this document.

---

## 27. API Lifecycle Management

- Every endpoint moves through a defined lifecycle: **Proposed → Approved (per the Decision Log process, `14_DECISION_LOG.md`) → Implemented → Documented (Section 25) → Active → Deprecated (Section 26) → Retired.**
- No endpoint skips a lifecycle stage — specifically, no endpoint is implemented before its shape is approved as consistent with this document, and no endpoint is retired while active client traffic depends on it without completing its deprecation window.
- Lifecycle stage is tracked centrally so that, at any point, the platform team can answer "what endpoints exist, in what state, used by what clients" — a requirement that directly supports the Maintainability non-functional requirement in `01_MASTER_HANDBOOK.md` Section 17.

---

## 28. API Performance Standards

- Every endpoint is designed against the Query Optimization Philosophy in `03_DATABASE_ARCHITECTURE.md` Section 6.4 — no endpoint is implemented in a way that requires an unbounded or unindexed query to satisfy it.
- Response-time expectations are defined per endpoint category (simple lookup, paginated list, report/aggregation) rather than a single platform-wide number, since these categories have legitimately different performance profiles — but every category has a defined, monitored expectation, none is left undefined.
- Endpoints that cannot complete synchronously within their category's expectation (e.g., large report generation) are designed to offload to Background Job Workers and return a trackable status, consistent with `02_SYSTEM_ARCHITECTURE.md` Section 4.6, rather than holding a client connection open indefinitely.

---

## 29. API Monitoring Standards

- Every request is traceable end-to-end via a correlation/request ID, consistent with `02_SYSTEM_ARCHITECTURE.md` Section 13.
- API-level metrics (latency, error rate, traffic volume) are tracked per endpoint and per tenant, consistent with the tenant-aware Monitoring Strategy in `02_SYSTEM_ARCHITECTURE.md` Section 14, so that a single tenant's anomalous usage is visible without being conflated with platform-wide averages.
- Elevated error rates, authentication anomalies, and rate-limit rejection spikes are alerting conditions, not just passively logged data.

---

## 30. API Error Codes Philosophy

- Every error condition maps to a **stable, machine-readable error code**, distinct from (and more specific than) the HTTP status code (Section 9) — HTTP status communicates the general category, the error code communicates the precise condition, so clients can build reliable, specific handling without parsing human-readable messages.
- Error codes are namespaced by domain (consistent with the resource/module structure in `03_DATABASE_ARCHITECTURE.md` Section 3) so a code's origin is identifiable at a glance.
- Error codes, once published, are never repurposed to mean something different — a code's meaning is as permanently stable as an API version's contract (Section 2); a genuinely new error condition receives a new code, never a redefinition of an existing one.

---

## 31. API Testing Philosophy

- Every endpoint requires, at minimum: contract/schema tests (does the response match the standards in this document), authorization tests (does every role/tenant/branch boundary in Section 15 hold, including negative cases), and validation tests (Section 21), before it is considered complete — mirroring the phase-completion Definition of Done in `01_MASTER_HANDBOOK.md` Section 16.
- Tenant-isolation testing is treated as a first-class, mandatory test category for every endpoint that touches School- or Branch-owned data — a passing functional test suite that has never attempted a cross-tenant access is not considered a complete test suite under this architecture.
- Detailed testing methodology, tooling, and coverage targets are owned by `10_TESTING_GUIDE.md`; this document fixes only the categories of testing that are mandatory for any endpoint to reach "Active" lifecycle status (Section 27).

---

## 32. API Naming Examples (Conceptual Only)

The following illustrate the naming standards in Sections 3–5 conceptually. They are **not** endpoint specifications, request/response contracts, or an exhaustive list — actual endpoint definitions are a future, separate deliverable.

| Concept | Conceptual Path Pattern | Method | Purpose (conceptual) |
|---|---|---|---|
| List Students (caller's own tenant/branch scope) | `/v1/students` | GET | Retrieve a paginated collection of Students |
| Retrieve one Student | `/v1/students/{studentId}` | GET | Retrieve a single Student resource |
| Create a Student (via Admission approval) | `/v1/students` | POST | Create a new Student resource |
| Update a Student (partial) | `/v1/students/{studentId}` | PATCH | Apply a partial update to a Student |
| Retire a Student | `/v1/students/{studentId}` | DELETE | Soft-delete a Student per `03_DATABASE_ARCHITECTURE.md` Section 2.6 |
| List Attendance Records for a Section | `/v1/sections/{sectionId}/attendance-records` | GET | Retrieve a paginated collection nested under its owning Section |
| Record a Payment | `/v1/invoices/{invoiceId}/payments` | POST | Create a Payment against an Invoice, idempotency-key-protected (Section 20) |
| List a User's Notifications | `/v1/notifications` | GET | Retrieve the caller's own paginated notification collection |

These examples are illustrative of pattern only; naming of resources not yet approved in `03_DATABASE_ARCHITECTURE.md` (e.g., anything under the Reserved Extended Services or AI clusters) is deferred until those clusters are formally activated.

---

## 33. Explicit Non-Goals of This Document

- This document does not implement any endpoint, controller, or business logic.
- This document does not generate an OpenAPI/Swagger specification.
- This document does not define specific error code values or response field lists — only the philosophy and structure they must follow.
- This document does not set numeric rate limits, token expiry durations, or performance SLA numbers — those are operational parameters owned by `08_DEPLOYMENT_GUIDE.md` and `09_SECURITY_GUIDE.md`.
- This document does not define UI behavior (`05_UI_UX_DESIGN_SYSTEM.md`) or database schema (`03_DATABASE_ARCHITECTURE.md`, already locked).

---

**End of 04_API_STANDARDS.md**
