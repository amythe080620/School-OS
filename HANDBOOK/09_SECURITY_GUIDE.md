# 09_SECURITY_GUIDE.md
## School OS — Security Guide

**Document Status:** 🔒 LOCKED — Approved & Ratified as Permanent Project Constitution — Revision 3 (Post Enterprise Security Readiness Review). No further modification without explicit owner-approved revision request.
**Version:** 1.0
**Status:** LOCKED
**Architecture State:** APPROVED
**Review Status:** APPROVED
**Document Owner:** Chief Enterprise Software Architect
**Authority:** This document implements `01_MASTER_HANDBOOK.md` (LOCKED), `02_SYSTEM_ARCHITECTURE.md` (LOCKED), `03_DATABASE_ARCHITECTURE.md` (LOCKED), `04_API_STANDARDS.md` (LOCKED), `05_UI_UX_DESIGN_SYSTEM.md` (LOCKED), `06_DEVELOPMENT_RULES.md` (LOCKED), `07_PHASE_DEVELOPMENT_PLAN.md` (LOCKED), and `08_DEPLOYMENT_GUIDE.md` (LOCKED). Where any apparent conflict exists, those documents take precedence and this document must be corrected to match them.
**Scope Note:** This document defines security **standards, governance, architecture, and operational policy only**. It contains **no source code, no SQL, no firewall rules, and no infrastructure configuration**. It fills in every security-implementation detail that `01`–`08` deliberately deferred to it (token/session mechanics, secrets management, encryption specifics, vulnerability management, penetration-testing posture).

---

## 1. Security Philosophy

- Security is a foundational, non-negotiable property of School OS, not a later-phase enhancement — this document operationalizes the Security Philosophy already fixed in `01_MASTER_HANDBOOK.md` Section 15.3 and the layered-defense principle in `02_SYSTEM_ARCHITECTURE.md` Section 5.
- Security is **layered by design**: no single control is trusted as the sole safeguard for any sensitive capability — application-layer checks, Row Level Security (Section 6), and infrastructure controls (`08_DEPLOYMENT_GUIDE.md`) each independently hold, consistent with the defense-in-depth principle already established across `02`, `03`, and `06`.
- Security decisions default to the **most restrictive option** whenever a choice is ambiguous — fail-closed, not fail-open, mirroring the binding rule already fixed in `02_SYSTEM_ARCHITECTURE.md` Section 16.
- Security applies **identically to every engineer and every AI coding assistant** working on the codebase, consistent with `06_DEVELOPMENT_RULES.md` Section 38 — no relaxed bar for AI-generated code, and no security control is ever bypassed for development convenience.

---

## 2. Zero Trust Architecture

- No request is trusted by virtue of its origin (internal network, authenticated session, prior successful request) — every request is authenticated and authorized on its own merits at every layer, consistent with the fixed request flow in `02_SYSTEM_ARCHITECTURE.md` Section 6 (Gateway → Auth → Tenant Context → Authorization → Business Logic).
- Internal service-to-service calls (Core API → Notification Service, Core API → File/Media Service, per `02_SYSTEM_ARCHITECTURE.md` Section 4) authenticate to each other explicitly; no internal call is granted implicit trust purely because it originates from within the platform's own infrastructure.
- No client-supplied value is ever trusted for identity, role, tenant, or audit fields, consistent with `04_API_STANDARDS.md` Section 6 and `06_DEVELOPMENT_RULES.md` Section 26 — this document extends that principle as the binding Zero Trust posture for every layer, not only the API surface.
- Zero Trust applies to human operators as well as systems: Super Admin access into tenant-specific data (`01_MASTER_HANDBOOK.md` Section 9) is never an ambient privilege — it is an explicit, individually-authorized, and audited action every time (Section 21).
- **Shared responsibility boundary:** physical security of underlying infrastructure (data center access, hardware, host-level isolation) is inherited from the cloud infrastructure provider selected under `08_DEPLOYMENT_GUIDE.md` Section 2, and is not a control this document implements directly — this document's Zero Trust posture is deliberately designed to hold even under the assumption that the underlying infrastructure layer could be compromised, rather than depending on physical-layer trust. Vendor physical/infrastructure security posture is evaluated as part of the cloud-vendor selection criteria (`08_DEPLOYMENT_GUIDE.md` Section 2) and recorded in `14_DECISION_LOG.md`.

---

## 3. Authentication Security

- Authentication implements the flow fixed in `02_SYSTEM_ARCHITECTURE.md` Section 7 and the standards in `04_API_STANDARDS.md` Section 14; this document fixes the security-hardening detail those documents deferred.
- Credential verification uses a modern, salted, computationally-expensive hashing algorithm (e.g., a memory-hard KDF) for any locally-stored password — plaintext or reversibly-encrypted password storage is never permitted under any circumstance.
- Failed authentication attempts are rate-limited and progressively throttled per account and per source, distinct from the general API rate limiting in `04_API_STANDARDS.md` Section 19, to resist credential-stuffing and brute-force attacks specifically.
- Authentication failure responses are uniform regardless of whether the failure was due to an unknown account or an incorrect credential — this prevents account enumeration, extending the same non-disclosure principle `04_API_STANDARDS.md` Section 9 already applies to tenant-existence checks.

---

## 4. Authorization & RBAC

- Authorization implements the three-step flow (Role → Permission → Tenant-match) fixed in `02_SYSTEM_ARCHITECTURE.md` Section 8 and `04_API_STANDARDS.md` Section 15 — this document adds no new authorization steps, it hardens their implementation.
- The eight fixed Roles and their Permission-configurability boundary are exactly as defined in `01_MASTER_HANDBOOK.md` Section 12: Roles are platform-fixed; Permissions bound to configurable roles vary only within limits the platform defines, never extended ad hoc by a School beyond those limits.
- Authorization checks are implemented through shared, centrally-tested middleware, never duplicated ad hoc per endpoint, consistent with `06_DEVELOPMENT_RULES.md` Section 26 — this document adds the requirement that this middleware itself is subject to dedicated security testing (Section 31) given its role as a single point of failure if defective.
- Privilege escalation paths are explicitly enumerated and reviewed: any action that changes a User's own Role or Permissions requires a *different, higher-privileged* actor than the User being modified — a User can never grant themselves elevated privileges.

---

## 5. Multi-Tenant Security

- The School is the sole tenant boundary (`01_MASTER_HANDBOOK.md` Glossary, `03_DATABASE_ARCHITECTURE.md` Section 1.3) — this document's entire multi-tenant security posture exists to make cross-tenant data access structurally impossible, not merely policy-discouraged.
- Tenant isolation is enforced at three independently-sufficient layers (`03_DATABASE_ARCHITECTURE.md` Section 1.3): application-layer tenant-scoped queries, Row Level Security (Section 6), and — as a security-specific addition — mandatory tenant-isolation adversarial testing (Section 31) before any release that touches tenant-owned data reaches Production.
- Cross-tenant data leakage is treated as a **Severity-1 security incident** (Section 24) regardless of scale or apparent impact — a single-record cross-tenant leak receives the same incident-response rigor as a large-scale breach, because it invalidates the platform's core commercial guarantee (`01_MASTER_HANDBOOK.md` Section 5).
- Super Admin's cross-tenant visibility (`01_MASTER_HANDBOOK.md` Section 9, `03_DATABASE_ARCHITECTURE.md` Section 5.4) is implemented as a distinct, explicitly-audited access path — never the same code path used for a School's own within-tenant access, so a defect in ordinary tenant-scoped logic can never accidentally grant cross-tenant visibility.

---

## 6. Row Level Security (RLS)

- RLS is the database-level, non-bypassable last line of defense for tenant isolation, exactly as fixed in `03_DATABASE_ARCHITECTURE.md` Section 5.2 — this document adds the security-operational requirements around it.
- RLS policies are applied to every School-owned and Branch-owned table with **no exceptions without a documented, individually-approved waiver** recorded in `14_DECISION_LOG.md` — an undocumented RLS-exempt table is treated as a critical security defect, not an oversight to fix "later."
- RLS policy correctness is verified through dedicated automated tests that assert cross-tenant access fails, integrated into the Secure Development Lifecycle (Section 30) and run on every change to any RLS-governed table's access pattern, not only at initial implementation.
- The database connection/session used by the application layer carries the resolved tenant context that RLS policies key on (`03_DATABASE_ARCHITECTURE.md` Section 5.2); this context-setting mechanism is itself a security-critical code path subject to the same elevated review as authentication/authorization middleware (Section 4).

---

## 7. Session Management

- Session state is minimized consistent with the stateless service design in `02_SYSTEM_ARCHITECTURE.md` Section 15 — the platform relies on the Token Strategy (Section 8) rather than server-side session storage wherever possible.
- Where session-adjacent state exists (e.g., refresh token validity, Section 8), it is invalidatable: a Super Admin or School Administrator can force-terminate a specific User's active sessions (e.g., on account compromise, role change, or offboarding), consistent with `04_API_STANDARDS.md` Section 17's revocability requirement.
- Concurrent session behavior (whether a User may hold multiple simultaneous active sessions across devices) is a configurable security policy, defaulting to permissive (multiple devices allowed) for typical roles, with the ability to restrict this per-School as a security hardening option.
- Session/token identity is never derived from or tied to client-controllable values (e.g., IP address alone) as a sole validation factor, since these are unreliable on mobile networks (`01_MASTER_HANDBOOK.md` Section 15.1) and spoofable.

---

## 8. JWT & Refresh Token Policy

- Identity tokens (`04_API_STANDARDS.md` Section 16) are signed using a strong, modern algorithm; token signature verification occurs on every request before any tenant-context resolution, per `02_SYSTEM_ARCHITECTURE.md` Section 7.
- **Identity token expiry:** short-lived, on the order of **15 minutes**, minimizing the exposure window of a leaked or intercepted token.
- **Refresh token expiry:** longer-lived, on the order of **30 days** of inactivity, but **rotated on every use** (a used refresh token is invalidated and replaced) — refresh token reuse (presenting an already-rotated token) is treated as a signal of possible token theft and triggers immediate revocation of the entire token family plus a Security Monitoring alert (Section 22).
- **Client-side storage:** identity and refresh tokens are stored using the most secure mechanism available to each client type — web clients avoid exposing tokens to script-accessible storage where the platform's technology choices allow it; a future native Mobile App uses platform-provided secure credential storage. Storage specifics are an implementation decision recorded in `14_DECISION_LOG.md`, bound by this security requirement.
- Tokens carry the minimum claims necessary (`02_SYSTEM_ARCHITECTURE.md` Section 7) — no sensitive personal or financial data is ever embedded in a token payload, since tokens are not treated as confidential-at-rest once issued to a client.

---

## 9. Password Policy

- Minimum password length of **12 characters**, with no arbitrary maximum-length restriction that would weaken the practical security of longer, stronger passphrases.
- No mandatory periodic password rotation absent a specific compromise indicator — forced periodic rotation is a deprecated practice known to encourage weaker, predictable password patterns; rotation is triggered by evidence (Section 24), not a calendar.
- Passwords are checked against a known-breached-password list at creation/change time, rejecting any match, consistent with modern password-security guidance.
- Password reset flows never reveal whether a submitted identifier (email, username) corresponds to an existing account (Section 3's non-disclosure principle applied to password reset specifically), and reset tokens are single-use, short-lived, and invalidated immediately upon successful reset.

---

## 10. MFA Strategy

- Multi-Factor Authentication (MFA) is available platform-wide and is **mandatory for all elevated-privilege roles**: Super Admin, School Owner/Director, and School Administrator, given the scope of data and configuration these roles can affect.
- MFA is offered as an opt-in, encouraged security enhancement for all other roles (Branch Head, Teacher, Staff, Parent, Student) at launch, with a documented path to making it mandatory platform-wide as a future security hardening milestone (Section 34).
- MFA supports at minimum a time-based one-time-passcode (TOTP) method; specific additional method support (SMS, push-based) is an implementation decision recorded in `14_DECISION_LOG.md`, evaluated against the accessibility considerations in `05_UI_UX_DESIGN_SYSTEM.md` Section 34.
- MFA enrollment and recovery (lost second factor) follow a verified, auditable process — MFA recovery is never a simple email-only reset, since that would undermine the security benefit MFA is meant to provide.

---

## 11. API Security

- API security implements the standards already fixed in `04_API_STANDARDS.md` Section 18, extended here with implementation-level hardening: TLS 1.2 or higher is enforced for all traffic (Section 19), with older, deprecated TLS versions and weak cipher suites explicitly disabled at the Edge/API Gateway (`02_SYSTEM_ARCHITECTURE.md` Section 4.2).
- API responses never include internal implementation details (`04_API_STANDARDS.md` Section 7) in any environment, including Development and Staging — this is verified by automated response-inspection testing run on every change as part of the Secure Development Lifecycle (Section 30), not left to manual review alone.
- Every API dependency (headers, response envelope, error format) is treated as part of the platform's attack surface; deviations from the fixed `04_API_STANDARDS.md` contracts are flagged in Code Review (`06_DEVELOPMENT_RULES.md` Section 30) as a security-relevant finding, not merely a style issue.
- **Denial-of-service mitigation:** volumetric and application-layer denial-of-service attacks are mitigated at the Edge/API Gateway (`02_SYSTEM_ARCHITECTURE.md` Section 4.2) through infrastructure-level traffic filtering ahead of the per-tenant/per-user rate limiting already fixed in `04_API_STANDARDS.md` Section 19 and `08_DEPLOYMENT_GUIDE.md` Section 12 — the rate-limiting layer protects tenant fairness under normal-to-elevated load, while edge-level DoS mitigation protects platform availability itself under hostile load, and the two are treated as distinct, complementary controls rather than a single mechanism doing both jobs.

---

## 12. Input Validation

- Input validation implements the layered approach already fixed in `04_API_STANDARDS.md` Section 21 and `06_DEVELOPMENT_RULES.md` Section 25 — this document adds the security lens: validation exists not only for data correctness but as the first line of defense against injection and malformed-input attacks (Sections 13–15).
- All input is validated against an explicit allow-list of expected shape, type, and range wherever feasible, rather than a deny-list of known-bad patterns — allow-list validation is resilient to novel attack patterns a deny-list has not yet anticipated.
- Validation occurs before any input reaches business logic or a data store, consistent with the fixed layering (API → Service → Database constraints, `03_DATABASE_ARCHITECTURE.md` Section 7.4) — no layer assumes a prior layer has already sanitized the input.

---

## 13. SQL Injection Prevention

- All database access uses parameterized queries or a vetted query-builder/ORM that inherently separates code from data — raw, string-concatenated SQL construction from any user-supplied input is prohibited platform-wide, with no exceptions.
- The Repository Pattern (`06_DEVELOPMENT_RULES.md` Section 23) is the single point through which all data access occurs, making this prohibition structurally enforceable and centrally reviewable rather than dependent on discipline at every call site.
- Automated static analysis (Section 30) scans for raw SQL construction patterns as part of the CI pipeline (`08_DEPLOYMENT_GUIDE.md` Section 5), flagging violations before they reach Code Review.

---

## 14. XSS Prevention

- All user-supplied content rendered in any client (Admin/Teacher/Parent/Student Portals, Public Website) is treated as untrusted and is contextually escaped/encoded at render time by default — raw HTML injection from user input is never permitted without an explicit, individually-justified exception.
- Rich-text or formatted content (e.g., Announcements, per `03_DATABASE_ARCHITECTURE.md` Section 3.8) that legitimately requires limited formatting is processed through a vetted sanitization allow-list (permitted tags/attributes only), never rendered as raw, unsanitized HTML.
- Content-Security-Policy and equivalent browser-level protections are enabled platform-wide as a defense-in-depth layer behind, not instead of, proper output encoding.

---

## 15. CSRF Protection

- State-changing requests (`POST`/`PUT`/`PATCH`/`DELETE`, per `04_API_STANDARDS.md` Section 5) originating from a browser-based client are protected against Cross-Site Request Forgery through anti-CSRF tokens or equivalent same-site/origin-verification mechanisms, consistent with the token-based authentication model (Section 8).
- CSRF protection applies specifically to the browser-based web portals; token-bearer-based API calls from non-browser clients (a future native Mobile App) are protected primarily through the Authentication/Authorization layers (Sections 3–4), since CSRF is fundamentally a browser-cookie-trust attack pattern.

---

## 16. File Upload Security

- File uploads implement the File/Media Service access path fixed in `02_SYSTEM_ARCHITECTURE.md` Section 10 and `04_API_STANDARDS.md` Section 22 — this document adds the security-hardening requirements: every uploaded file is scanned for known malicious content before being made retrievable, file type is validated by content inspection (not solely by client-supplied filename/extension), and file size limits are enforced before the file reaches storage.
- Uploaded files are never served from a location or in a manner that allows them to execute as code in the context of the platform's own domain — uploaded content is treated as data, never as executable application logic.
- Every file access requires the same authentication, tenant-context, and authorization checks as any other resource (`04_API_STANDARDS.md` Section 22) — a file's storage location or URL is never itself a substitute for an access-control check.

---

## 17. Secrets Management

- Secrets (database credentials, signing keys, third-party API keys) are stored exclusively in a dedicated secrets-management system, never in source control, environment-variable files committed to a repository, or CI/CD pipeline definitions in plaintext, consistent with `06_DEVELOPMENT_RULES.md` Section 16 and `08_DEPLOYMENT_GUIDE.md` Section 14.
- Secrets are scoped per environment (Development/Staging/Production, `08_DEPLOYMENT_GUIDE.md` Section 3) with no secret ever shared across environments — a Staging database credential is never valid against Production infrastructure, and vice versa.
- **Rotation policy:** signing keys and high-sensitivity credentials are rotated at least every **90 days**, or immediately upon any suspected exposure (Section 24), whichever comes first; rotation is automated and does not require application downtime, consistent with the Zero-Downtime Deployment Strategy in `08_DEPLOYMENT_GUIDE.md` Section 15.
- Access to the secrets-management system itself is restricted to the minimum necessary engineering roles and is fully audit-logged (Section 21) — secrets access is treated with the same rigor as production tenant-data access.

---

## 18. Encryption at Rest

- All tenant data at rest — the primary PostgreSQL database (`03_DATABASE_ARCHITECTURE.md` Section 1.2), its backups (`08_DEPLOYMENT_GUIDE.md` Section 7), and File/Media Service storage (`02_SYSTEM_ARCHITECTURE.md` Section 10) — is encrypted using industry-standard encryption (e.g., AES-256 or equivalent) provided by the underlying infrastructure layer.
- Encryption-at-rest is enabled by default in every environment, including Development and Staging, consistent with the environment-parity principle in `08_DEPLOYMENT_GUIDE.md` Section 16 — encryption is never a Production-only hardening step.
- Field-level encryption (encrypting specific highly-sensitive columns beyond whole-database encryption) is applied where the sensitivity of a specific data category (e.g., certain financial identifiers) warrants an additional layer beyond storage-level encryption, evaluated per data category and recorded in `14_DECISION_LOG.md`.

---

## 19. Encryption in Transit

- All network traffic — client-to-Gateway, Gateway-to-service, service-to-service, and service-to-database — is encrypted in transit using TLS 1.2 or higher, with no plaintext internal traffic permitted even within the platform's own private network, consistent with the Zero Trust posture (Section 2).
- Certificate management (issuance, renewal, revocation) is automated to prevent expiry-driven outages or lapses into unencrypted fallback behavior.
- Any legacy or third-party integration that cannot support the platform's minimum TLS standard is either upgraded, wrapped behind a compliant proxy, or explicitly rejected — an integration is never permitted to lower the platform's encryption-in-transit floor.

---

## 20. Key Management

- Cryptographic keys (token-signing keys, encryption keys, Section 8/18) are generated, stored, and rotated through a dedicated key-management system, distinct from general application secrets (Section 17) given their heightened sensitivity and platform-wide blast radius if compromised.
- Key access follows the principle of least privilege (`02_SYSTEM_ARCHITECTURE.md` Section 8's authorization principle, applied to infrastructure operators) — no individual engineer holds standing, unaudited access to production signing or encryption keys.
- Key compromise triggers immediate rotation (Section 17) and is treated as a Severity-1 security incident (Section 24) regardless of whether exploitation is confirmed, since the exposure window itself is the risk.

---

## 21. Audit Logging

- Audit logging implements the standards already fixed in `04_API_STANDARDS.md` Section 24 and `03_DATABASE_ARCHITECTURE.md` Section 3.11 — this document adds the security-specific completeness requirement: every authentication event (success and failure), every authorization denial, every Super Admin cross-tenant access, every secrets/key access (Sections 17, 20), and every MFA enrollment/recovery event is audit-logged without exception.
- Audit logs are immutable once written — no application code path, including administrative tooling, can modify or delete an audit log entry; retention and archival follow the Backup Security requirements (Section 25).
- Audit logs are themselves access-controlled and tenant-scoped for School-level audit data, with platform-level audit logs (Super Admin actions) kept structurally separate, consistent with `03_DATABASE_ARCHITECTURE.md` Section 3.11's ownership distinction.

---

## 22. Security Monitoring

- Security monitoring extends the general Monitoring Strategy (`02_SYSTEM_ARCHITECTURE.md` Section 14, `04_API_STANDARDS.md` Section 29) with security-specific signal: repeated authentication failures, authorization-denial spikes, refresh-token-reuse events (Section 8), unusual cross-tenant access patterns by Super Admin accounts, and anomalous data-access volume per tenant.
- Security-relevant alerts are routed to the highest severity tier (`08_DEPLOYMENT_GUIDE.md` Section 13), escalated immediately rather than batched with routine operational alerts, consistent with that document's existing severity-tiering commitment.
- Security monitoring dashboards are reviewed on a defined regular cadence (not only reactively, after an alert fires), so that slow-forming attack patterns that don't individually cross an alert threshold are still surfaced.

---

## 23. Threat Detection

- Threat detection focuses first on the platform's highest-value asset per its own business model: tenant data isolation (Section 5) — detection logic specifically targets any request pattern that could indicate an attempted or successful cross-tenant access.
- Automated anomaly detection (unusual login geography/timing, unusual bulk data export, unusual permission-escalation attempts) supplements rule-based alerting (Section 22), evaluated and tuned to minimize false-positive fatigue while not silently missing genuine threats.
- Threat intelligence relevant to the platform's technology stack (known vulnerability disclosures affecting dependencies, per Section 29) feeds directly into Vulnerability Management (Section 28) prioritization.

---

## 24. Incident Response

- Every security incident is triaged into a severity tier, with **Severity-1** reserved for confirmed or suspected cross-tenant data exposure, key/secret compromise, or any incident with actual or potential impact on tenant data confidentiality/integrity — Severity-1 incidents trigger immediate, all-hands response regardless of when they are discovered.
- Incident response follows a defined sequence: contain → assess scope (which tenants, which data) → remediate → notify affected parties per the Privacy & Data Protection requirements (Section 26) → conduct a post-incident review.
- Every incident, regardless of severity, is logged in `14_DECISION_LOG.md` with root cause and remediation, consistent with the Technical Debt/Decision-tracking discipline already established in `06_DEVELOPMENT_RULES.md` Section 37 and `07_PHASE_DEVELOPMENT_PLAN.md` Section 16.
- Incident response readiness is exercised (not only theoretical) as part of Phase 7 Hardening (`07_PHASE_DEVELOPMENT_PLAN.md` Section 27.7), consistent with the Rollback-drill principle already established in `08_DEPLOYMENT_GUIDE.md` Section 10.

---

## 25. Backup Security

- Backups (`08_DEPLOYMENT_GUIDE.md` Section 7) are encrypted at rest and in transit (Sections 18–19) with the same rigor as primary production data — a backup is never a weaker-security copy of the data it protects.
- Backup access is restricted and audit-logged (Section 21) to the same standard as production database access — the ability to restore a backup is equivalent in sensitivity to the ability to read the live database, and is governed accordingly.
- Off-region backup copies (`08_DEPLOYMENT_GUIDE.md` Section 2) are subject to the same encryption and access-control requirements as primary-region backups, with no reduced security posture for disaster-recovery copies.

---

## 26. Privacy & Data Protection

- Personal data (student, staff, parent identifiers and records) is handled under data-minimization and purpose-limitation principles — only data genuinely required for a Business Module's function (`01_MASTER_HANDBOOK.md` Section 14) is collected and retained.
- Data subject rights (access to one's own data, correction, and deletion requests where legally applicable) are supported through defined, auditable processes; deletion requests are reconciled against the Soft Delete and Retirement/Purging lifecycle already fixed in `03_DATABASE_ARCHITECTURE.md` Section 1.5 — a privacy-driven deletion request is one of the few legitimate triggers for the "rare, deliberate" purging path that section describes.
- Data protection practices are designed to be adaptable to applicable regional regulatory requirements without structural rework, consistent with the jurisdiction-agnostic Compliance-readiness NFR in `01_MASTER_HANDBOOK.md` Section 17 — this document does not commit to a specific jurisdiction's named regulatory framework, per that same principle.
- Any confirmed personal-data breach is handled through the Incident Response process (Section 24) with parallel evaluation of applicable notification obligations, tracked and recorded in `14_DECISION_LOG.md`.

---

## 27. Compliance Strategy

- Consistent with `01_MASTER_HANDBOOK.md` Section 17, this platform is designed to be **compliance-ready and jurisdiction-adaptable** rather than certified against one specific named regulatory framework at Version 1.0 — the underlying controls (encryption, access control, audit logging, data minimization) are the substance that any specific compliance certification would build upon.
- As the platform scales into specific markets/regions (per the Future Growth Strategy, `03_DATABASE_ARCHITECTURE.md` Section 9), jurisdiction-specific compliance obligations are evaluated and formally adopted through the same handbook-amendment process used for any other scope change (`01_MASTER_HANDBOOK.md` Section 19), recorded in `14_DECISION_LOG.md`.
- Compliance posture is reviewed at least annually and whenever a new Business Module or data category is introduced (`07_PHASE_DEVELOPMENT_PLAN.md` Section 24, Future Enhancement Strategy).

---

## 28. Vulnerability Management

- Known vulnerabilities (in the platform's own code, dependencies per Section 29, or infrastructure) are triaged by severity and remediated within a defined window: Critical/High severity vulnerabilities are remediated within **7 days** of confirmed applicability to the platform; Medium within **30 days**; Low is scheduled as ordinary Technical Debt (`06_DEVELOPMENT_RULES.md` Section 37).
- Vulnerability scanning is continuous and automated, integrated into the CI/CD pipeline (`08_DEPLOYMENT_GUIDE.md` Section 5) — a vulnerability is never discovered only through manual, periodic review as the sole detection mechanism.
- Every remediated vulnerability is verified as actually fixed (re-scanned, not just assumed fixed based on the code change) before being closed.

---

## 29. Dependency Security

- Third-party dependencies (`06_DEVELOPMENT_RULES.md` Section 17) are continuously scanned for known vulnerabilities as part of the CI pipeline (`08_DEPLOYMENT_GUIDE.md` Section 5) — a dependency with a known Critical/High vulnerability blocks the pipeline from promoting to Staging (`08_DEPLOYMENT_GUIDE.md` Section 4) until resolved or explicitly, temporarily waived with documented justification in `14_DECISION_LOG.md`.
- New dependencies are evaluated for maintenance health and security track record before adoption, consistent with `06_DEVELOPMENT_RULES.md` Section 17 — an unmaintained or historically vulnerability-prone dependency is avoided even if functionally convenient.
- Dependency versions are kept current through a deliberate, tested update cadence (`06_DEVELOPMENT_RULES.md` Section 17), rather than allowed to drift indefinitely behind upstream security patches.

---

## 30. Secure Development Lifecycle

- Security is integrated into every stage of the Feature Development Workflow (`06_DEVELOPMENT_RULES.md` Section 34): design decisions are checked against this document during the design/approval step; implementation follows the secure-coding requirements in this document (Sections 11–16); Code Review (`06_DEVELOPMENT_RULES.md` Section 30) explicitly checks for the security patterns fixed here; and no feature reaches the Definition of Done (`06_DEVELOPMENT_RULES.md` Section 39) without its mandatory security-relevant test categories (Section 31) passing.
- Static analysis and automated security scanning (Sections 13, 29) run on every change as part of CI (`08_DEPLOYMENT_GUIDE.md` Section 5), not only at release milestones.
- Security training/awareness of this document's requirements is a prerequisite for any engineer or AI coding assistant contributing code, mirroring the "internalize `00`–`05` before writing code" expectation already fixed in `06_DEVELOPMENT_RULES.md` Section 1, extended to include this document.

---

## 31. Penetration Testing Strategy

- Dedicated penetration testing (as distinct from automated vulnerability scanning, Section 28) is performed at least annually against the Production environment, and additionally as a mandatory Phase 7 Hardening activity (`07_PHASE_DEVELOPMENT_PLAN.md` Section 27.7) before the platform's initial Beta Release.
- Penetration testing scope explicitly includes tenant-isolation adversarial testing (Section 5) as a first-class objective, not an incidental finding category — testers are specifically tasked with attempting cross-tenant data access.
- Findings are triaged through the same Vulnerability Management severity/remediation windows (Section 28); Critical findings block the associated Phase's Exit Criteria (`07_PHASE_DEVELOPMENT_PLAN.md` Section 6) or, for post-launch testing, are treated as Severity-1 incidents (Section 24) if actively exploitable.

---

## 32. Disaster Recovery Security

- Disaster Recovery procedures (`08_DEPLOYMENT_GUIDE.md` Sections 8–9) preserve every security property of the live platform through a restore — restored data carries the same encryption (Sections 18–19), the same RLS enforcement (Section 6), and the same access controls as pre-disaster data; a DR restore is never permitted to produce a temporarily-less-secure state.
- DR testing (`08_DEPLOYMENT_GUIDE.md` Section 9) is performed against isolated environments specifically so that a DR test itself can never become a security incident (e.g., accidentally exposing restored tenant data to unauthorized access during the test).
- Access to DR/restore tooling is restricted and audit-logged (Section 21) to the same standard as production data access (Section 25).

---

## 33. Business Continuity Security

- Business continuity (the platform's ability to keep operating, distinct from disaster recovery's ability to restore data) depends on the High-Availability floor and single-region risk mitigation already fixed in `08_DEPLOYMENT_GUIDE.md` Section 11 — this document adds that continuity planning explicitly includes security-team availability (incident response, Section 24) as a continuity-critical function, not only infrastructure uptime.
- Key personnel dependency for security-critical operations (key management, Section 20; incident response, Section 24) is mitigated through documented procedures and more than one authorized individual capable of performing each critical action — no single-person dependency exists for any security-critical capability.
- Business continuity plans are reviewed alongside the Risk Management cadence already established in `07_PHASE_DEVELOPMENT_PLAN.md` Section 16.

---

## 34. Future Security Roadmap

- **Near-term (post-Version 1.0):** move MFA from mandatory-for-elevated-roles (Section 10) toward mandatory platform-wide as adoption data supports it; expand automated security testing coverage as new Business Modules activate per `07_PHASE_DEVELOPMENT_PLAN.md`.
- **Mid-term:** evaluate and adopt jurisdiction-specific compliance certifications (Section 27) as the platform expands into specific regional markets; expand field-level encryption (Section 18) coverage as new sensitive data categories are introduced by future modules (e.g., activated Extended Services, `03_DATABASE_ARCHITECTURE.md` Section 3.7).
- **Long-term:** re-evaluate the entire security posture at each Future Growth Strategy stage transition (`03_DATABASE_ARCHITECTURE.md` Section 9), since security requirements appropriate at 10 Schools (e.g., manual quarterly DR tests) may require automation and dedicated security-engineering capacity at 10,000 Schools.
- Any security roadmap item that would change a control fixed in this document follows the same handbook-amendment and approval process as any other locked-document change (`01_MASTER_HANDBOOK.md` Section 19).

---

## 35. Explicit Non-Goals of This Document

- This document does not contain source code, SQL, firewall rules, or infrastructure configuration of any kind.
- This document does not name a specific secrets-management product, key-management service, or penetration-testing vendor — those are implementation decisions recorded in `14_DECISION_LOG.md`, evaluated against the requirements fixed here.
- This document does not certify compliance with any specific named regulatory framework (e.g., a particular country's data protection law) — see Section 27 for the jurisdiction-adaptable compliance posture.
- This document does not redefine authentication/authorization flow, RLS philosophy, or API security requirements already fixed in `02`, `03`, and `04` (all locked) — it hardens and operationalizes them.
- This document does not define testing tooling or methodology beyond the security-specific test categories referenced in Sections 6, 11, and 31 — general testing methodology is owned by `10_TESTING_GUIDE.md`.

---

**End of 09_SECURITY_GUIDE.md**
