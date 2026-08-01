# 08_DEPLOYMENT_GUIDE.md
## School OS — Deployment Guide

**Document Status:** 🔒 LOCKED — Approved & Ratified as Permanent Project Constitution — Revision 3 (Post Enterprise Deployment Readiness Review). No further modification without explicit owner-approved revision request.
**Version:** 1.0
**Status:** LOCKED
**Architecture State:** APPROVED
**Review Status:** APPROVED
**Document Owner:** Chief Enterprise Software Architect
**Authority:** This document implements `01_MASTER_HANDBOOK.md` (LOCKED), `02_SYSTEM_ARCHITECTURE.md` (LOCKED), `03_DATABASE_ARCHITECTURE.md` (LOCKED), `04_API_STANDARDS.md` (LOCKED), `05_UI_UX_DESIGN_SYSTEM.md` (LOCKED), `06_DEVELOPMENT_RULES.md` (LOCKED), and `07_PHASE_DEVELOPMENT_PLAN.md` (LOCKED). Where any apparent conflict exists, those documents take precedence and this document must be corrected to match them.
**Scope Note:** This document defines deployment **philosophy, standards, operational procedures, and numeric operational parameters only**. It contains **no infrastructure-as-code, no CI/CD pipeline scripts, no Dockerfiles, Kubernetes manifests, or Terraform/cloud-provider configuration**. It fills in the operational parameters that `01`–`07` deliberately deferred to it (RPO/RTO targets, backup schedule, promotion procedure, CI/CD tooling approach, infrastructure model).

---

## 1. Deployment Philosophy

- Deployment exists to deliver the System Architecture (`02_SYSTEM_ARCHITECTURE.md`) faithfully into running infrastructure — this document operationalizes `02` Section 15 (Deployment Architecture) and Section 18 (Backup & DR), it does not redefine them.
- Every deployment is **repeatable and environment-parity-preserving**: the same artifact that passed Staging is the artifact promoted to Production, never rebuilt or reconfigured differently per environment, consistent with `02_SYSTEM_ARCHITECTURE.md` Section 15's identical-schema-across-environments guarantee.
- No deployment step is manual where it can be automated and verified; manual, undocumented production changes are never permitted, consistent with the Change Management discipline in `07_PHASE_DEVELOPMENT_PLAN.md` Section 17.
- Deployment safety (rollback readiness, backup verification) is never sacrificed for release speed, mirroring the Quality Gates discipline in `06_DEVELOPMENT_RULES.md` Section 40 and `07_PHASE_DEVELOPMENT_PLAN.md` Section 15.

---

## 2. Infrastructure & Cloud Model

- School OS is deployed on a cloud infrastructure model supporting the single shared PostgreSQL database and horizontally-scalable stateless backend services fixed in `02_SYSTEM_ARCHITECTURE.md` Sections 4 and 15 — no infrastructure choice may require an architecture change to accommodate it.
- The platform launches on a **single-region deployment**, consistent with the Assumptions in `01_MASTER_HANDBOOK.md` Section 18, with a documented path to multi-region expansion reserved for the growth stages in `03_DATABASE_ARCHITECTURE.md` Section 9 — multi-region is not a Phase 0–8 requirement.
- **Accepted risk and mitigation:** single-region deployment carries an accepted, documented risk of full-service unavailability during a region-wide provider outage. This risk is mitigated, not eliminated, by: the multi-AZ instance distribution (Section 11) protecting against single-datacenter failure (the far more common failure mode); the independent, off-region backup copies (Section 7) ensuring data survives even a full-region loss; and the defined RTO (Section 8), which — for a region-wide outage specifically — assumes redeployment into a secondary region using those backups, and is therefore the upper bound of the stated 4-hour target rather than the typical case. This risk is formally re-evaluated at each Future Growth Strategy stage transition (`03_DATABASE_ARCHITECTURE.md` Section 9), at which point multi-region deployment is reconsidered against its added operational complexity.
- Specific cloud vendor selection is an implementation decision made and recorded via `14_DECISION_LOG.md`, evaluated against the Non-Functional Requirements in `01_MASTER_HANDBOOK.md` Section 17 (availability, scalability, portability) — this document fixes the evaluation criteria, not a vendor name.
- Infrastructure is provisioned through Infrastructure-as-Code (IaC) tooling to guarantee the repeatability principle in Section 1; the specific IaC tool is a `14_DECISION_LOG.md`-recorded choice, and its scripts/manifests are implementation artifacts living in the codebase (`06_DEVELOPMENT_RULES.md` Section 2), not reproduced in this handbook.

---

## 3. Environment Strategy

- Three environments are maintained at minimum, exactly as fixed in `02_SYSTEM_ARCHITECTURE.md` Section 15: **Development**, **Staging**, and **Production** — no additional environment bypasses this chain, and no environment is skipped for any release.
- **Development** is used for engineer-level feature validation (`02_SYSTEM_ARCHITECTURE.md` Section 15) and may use synthetic or anonymized data only — real tenant data is never present in Development, consistent with `02_SYSTEM_ARCHITECTURE.md` Section 15's data-separation requirement.
- **Staging** is configured to be representative of Production (same schema version, same service topology, comparable — though smaller-scale — infrastructure) so that Staging validation is a meaningful predictor of Production behavior, per `07_PHASE_DEVELOPMENT_PLAN.md` Section 12.
- **Production** serves live tenant traffic exclusively; direct, out-of-band changes to Production (manual database edits, manual config changes) are never permitted outside the promotion path (Section 4).
- Environment-specific configuration is externalized per `06_DEVELOPMENT_RULES.md` Section 15 — this document's role is to define *how* that configuration is deployed per environment, not to define new configuration values.

---

## 4. Environment Promotion Path

- Every change — code, configuration, and database migration — moves through the fixed path **Development → Staging → Production**, in that order, never reordered or skipped, per `02_SYSTEM_ARCHITECTURE.md` Section 15 and `07_PHASE_DEVELOPMENT_PLAN.md` Section 12.
- Promotion to Staging occurs automatically once a change passes its CI pipeline (Section 5) and mandatory test categories (`06_DEVELOPMENT_RULES.md` Section 29, `04_API_STANDARDS.md` Section 31).
- Promotion to Production requires: successful Staging validation, a passed Phase Review Gate or standard Code Review as applicable (`07_PHASE_DEVELOPMENT_PLAN.md` Section 9, `06_DEVELOPMENT_RULES.md` Section 30), a verified Rollback Plan (Section 10), and Owner/designated-approver sign-off consistent with `07_PHASE_DEVELOPMENT_PLAN.md` Section 10.
- Database migrations are promoted using the same path, applied in the same order in every environment, and are never applied directly to Production ahead of or independent from the application code that depends on them.

---

## 5. CI/CD Pipeline

- Every code change triggers an automated Continuous Integration pipeline that runs, at minimum: the mandatory test categories (`06_DEVELOPMENT_RULES.md` Section 29), static analysis/linting consistent with `06_DEVELOPMENT_RULES.md` Section 5 naming/style standards, and a build/artifact-creation step producing the exact deployable artifact used across all environments (Section 1's parity principle).
- Continuous Deployment to Staging is automatic on a passed CI run against the main integration branch, consistent with `06_DEVELOPMENT_RULES.md` Section 11 (Git Strategy) and `07_PHASE_DEVELOPMENT_PLAN.md` Section 11.
- Deployment to Production is a deliberate, gated action (Section 4) — Production deployment is never fully automatic/unattended for a platform of this tenant-isolation sensitivity, even where CI/CD tooling supports it.
- Pipeline configuration itself is versioned alongside the codebase it builds, subject to the same Code Review Standards (`06_DEVELOPMENT_RULES.md` Section 30) as any other change.

---

## 6. Database Deployment & High Availability

- The single shared PostgreSQL database (`03_DATABASE_ARCHITECTURE.md` Section 1.2) is deployed with standard high-availability replication (a primary instance plus at least one standby/replica) in Production, so that infrastructure-level failure of the primary does not constitute total platform data-access loss.
- Read replicas introduced per the growth strategy in `03_DATABASE_ARCHITECTURE.md` Section 9 (~100 Schools stage) are provisioned through this same deployment discipline — replica provisioning is an infrastructure scaling action, never a schema or ownership-model change.
- Database connection pooling (`03_DATABASE_ARCHITECTURE.md` Section 6.3) is deployed as shared infrastructure sitting between horizontally-scaled Core API instances and the database, consistent with `02_SYSTEM_ARCHITECTURE.md` Section 17.
- Database migrations (`03_DATABASE_ARCHITECTURE.md` Section 2.8) are applied through an automated, ordered, reversible migration runner as part of the promotion path (Section 4) — never applied by hand against any environment, including Development.

---

## 7. Database Backup Strategy

- **Schedule:** Full database backups are taken at least daily, with continuous point-in-time recovery capability (transaction log / WAL archiving) enabled at all times in Production, so that recovery is possible to any point within the retention window, not only to the last daily snapshot.
- **Retention:** Daily backups are retained for a minimum of 30 days; point-in-time recovery granularity is available for the most recent 7 days at minimum. Longer-term retention (monthly/yearly snapshots) is layered on top for compliance and historical-reporting purposes consistent with the Archiving Philosophy in `03_DATABASE_ARCHITECTURE.md` Section 6.5.
- **Tooling:** Backups use the managed backup capability of the chosen database infrastructure (Section 2) wherever available, supplemented by independent, off-platform backup copies so that a single infrastructure provider incident cannot destroy both primary data and its backups simultaneously.
- **Verification:** Every backup is periodically test-restored (Section 9) — an unverified backup is not considered a satisfied backup requirement under `03_DATABASE_ARCHITECTURE.md` Section 8.
- **Archiving thresholds:** Consistent with the Archiving Philosophy in `03_DATABASE_ARCHITECTURE.md` Section 6.5, records become eligible for migration to the archive tier once they have been operationally inactive for **24 months** (e.g., a closed Academic Session, a graduated/exited Student's records) — this threshold is an operational parameter, reviewed at each Future Growth Strategy stage transition (`03_DATABASE_ARCHITECTURE.md` Section 9) alongside the RPO/RTO review cadence (Section 8), and never applied to soft-deleted-but-recently-active data still within its normal retention window.

---

## 8. Recovery Objectives (RPO / RTO)

- **Recovery Point Objective (RPO):** No more than **15 minutes** of data loss in a full-platform disaster scenario, achieved through continuous point-in-time recovery (Section 7) rather than reliance on daily snapshots alone.
- **Recovery Time Objective (RTO):** Full-platform service restoration within **4 hours** of a declared disaster event, for the primary database and Core API/Auth services; secondary capabilities (e.g., Reporting & Analytics read replicas) may restore on a longer, explicitly documented timeline without blocking core-service RTO.
- These targets apply platform-wide (Section 7's platform-wide backup nature; consistent with `03_DATABASE_ARCHITECTURE.md` Section 8) since all tenants share one database — there is no per-tenant RPO/RTO variance.
- RPO/RTO targets are reviewed at least annually and whenever the Future Growth Strategy (`03_DATABASE_ARCHITECTURE.md` Section 9) moves the platform into a new scale tier, since infrastructure appropriate to 10 Schools may not sustain the same targets at 10,000.

---

## 9. Restore & Disaster Recovery Procedures

- **Platform-wide restore** (the default recovery path, per `03_DATABASE_ARCHITECTURE.md` Section 8) restores the entire shared database to a chosen point in time, preserving referential integrity and tenant isolation exactly as they existed at that point — this is the procedure exercised in routine DR testing (below).
- **Single-tenant restore** (recovering one School's data without affecting others) is a specialized procedure: it requires restoring a full platform-wide backup to an isolated environment, extracting only the affected School's tenant-scoped data (per `03_DATABASE_ARCHITECTURE.md` Section 5.1's tenant-reference columns), and reconciling it back into the live database without violating any other tenant's referential integrity. This procedure is slower and more operationally complex than platform-wide restore and is invoked only for genuine single-tenant data-loss incidents, never as the default response to a platform-wide event.
- **Disaster Recovery testing** is performed at least quarterly: a full platform-wide restore is exercised against an isolated environment (never directly against Production) and validated against the RPO/RTO targets in Section 8 — a DR procedure that has not been rehearsed within the last quarter is treated as unverified, consistent with `03_DATABASE_ARCHITECTURE.md` Section 8's "untested backup is not reliable" principle.
- Every DR test and every real recovery event is logged in `14_DECISION_LOG.md` with its outcome and any corrective action identified.

---

## 10. Rollback Procedures

- Every Production deployment has a pre-verified rollback path before it is executed, consistent with `07_PHASE_DEVELOPMENT_PLAN.md` Section 13 — this document defines the mechanics that satisfy that requirement.
- **Application rollback:** the CI/CD pipeline (Section 5) retains the previous known-good deployable artifact and can redeploy it directly, restoring the prior application version without a rebuild.
- **Database migration rollback:** every migration (`03_DATABASE_ARCHITECTURE.md` Section 2.8) is authored with a corresponding reverse migration; a rollback that includes a schema change executes the reverse migration as part of the rollback procedure, never leaving application and schema versions mismatched.
- **Rollback decision authority:** consistent with `07_PHASE_DEVELOPMENT_PLAN.md` Section 17, a rollback is a recorded Change Management event — the decision-maker and rationale are logged in `14_DECISION_LOG.md` even when executed urgently under incident pressure.
- Rollback capability is exercised (not just theoretically available) as part of Phase 7 Hardening (`07_PHASE_DEVELOPMENT_PLAN.md` Section 27.7), so the first real rollback a team performs is never during a live incident.

---

## 11. Scaling & Capacity Planning

- Infrastructure capacity is provisioned ahead of the Future Growth Strategy stages in `03_DATABASE_ARCHITECTURE.md` Section 9 (10 → 100 → 1,000 → 10,000 Schools) — capacity planning is proactive, tied to onboarding pipeline visibility (Platform Administration Module), not purely reactive to observed load.
- Horizontal scaling of stateless services (Core API, Auth Service, Background Job Workers, per `02_SYSTEM_ARCHITECTURE.md` Section 16) is automated based on defined load thresholds (request rate, queue depth) rather than manually triggered.
- Database vertical scaling and read-replica provisioning (Section 6) are planned checkpoints tied to the same growth stages, reviewed at each stage transition rather than deferred until performance degrades.
- **High-availability instance floor:** every stateless service (Core API, Auth Service, Background Job Workers, per `02_SYSTEM_ARCHITECTURE.md` Section 16) runs a minimum of two instances at all times in Production, distributed across at least two availability zones within the deployment region — a single-instance or single-zone deployment of any stateless service is never an acceptable Production configuration, since it would silently reintroduce the single-point-of-failure risk the horizontal-scaling architecture exists to eliminate.

---

## 12. Rate Limiting & Traffic Configuration

- The per-tenant and global rate-limiting *philosophy* is fixed in `04_API_STANDARDS.md` Section 19; this document sets the initial numeric starting points, which are operational parameters subject to revision via `14_DECISION_LOG.md` as real usage data accumulates:
  - **Global platform ceiling:** a conservative, generously-headroomed request-rate ceiling protecting infrastructure from unbounded abuse, set well above expected aggregate legitimate traffic at launch scale.
  - **Per-tenant default:** a per-School request-rate allotment sized for normal peak usage (e.g., start-of-day attendance marking, exam-result publishing) with headroom, reviewed per the Future Growth Strategy stages (Section 11).
  - **Per-user default:** a per-authenticated-user allotment within a tenant's overall ceiling, preventing a single compromised or misbehaving account from consuming a disproportionate share of that tenant's allotment (`04_API_STANDARDS.md` Section 19).
- Rate-limit thresholds are configuration, not code — they are adjustable per environment and per growth stage without a code deployment, consistent with `06_DEVELOPMENT_RULES.md` Section 15.

---

## 13. Monitoring & Alerting Infrastructure

- Monitoring infrastructure implements the Monitoring Strategy fixed in `02_SYSTEM_ARCHITECTURE.md` Section 14 and the API Monitoring Standards in `04_API_STANDARDS.md` Section 29 — this document specifies *how* that strategy is deployed (agents/exporters, dashboards, alert-routing), not new monitoring requirements.
- Alerting is routed to the platform operations function with defined severity tiers; tenant-isolation and security-relevant alerts (`06_DEVELOPMENT_RULES.md` Section 26) are always the highest severity tier, escalated immediately rather than batched with routine operational alerts.
- Monitoring infrastructure itself is deployed with the same environment-parity principle (Section 1) — Staging is monitored comparably to Production so that performance regressions are caught before Production promotion (Section 4).

---

## 14. Secrets & Configuration Deployment

- Secrets (database credentials, signing keys, third-party API keys) are deployed through a dedicated secrets-management mechanism, never embedded in deployment artifacts, environment-variable files committed to source control, or CI/CD pipeline definitions in plaintext, consistent with `06_DEVELOPMENT_RULES.md` Section 16.
- Detailed secrets-management tooling, rotation policy, and encryption specifics are owned by `09_SECURITY_GUIDE.md`; this document fixes that secrets deployment follows the same environment-promotion discipline (Section 4) — a Staging secret is never reused in Production, and vice versa.
- Configuration values (Section 3) are deployed per-environment through the same IaC/deployment pipeline as application code, keeping configuration under the same version-control and review discipline as any other change (`06_DEVELOPMENT_RULES.md` Section 30).

---

## 15. Zero-Downtime Deployment Strategy

- Production deployments use a rolling or blue-green deployment pattern across the horizontally-scaled, stateless backend instances (`02_SYSTEM_ARCHITECTURE.md` Sections 15–16), so that a deployment does not require a maintenance window or interrupt live tenant traffic under normal conditions.
- Database migrations that are backward-compatible with the currently-running application version are deployed ahead of the application change; migrations that are not backward-compatible are split into multiple backward-compatible steps rather than deployed as a single breaking change, preserving zero-downtime deployment even for schema evolution.
- Health checks (`02_SYSTEM_ARCHITECTURE.md` Section 15) gate traffic routing during a rolling deployment — new instances only receive traffic once they report healthy, and old instances are not terminated until replacement instances are confirmed healthy.

---

## 16. Environment Parity

- Staging infrastructure topology mirrors Production (same service boundaries, same database engine version, same schema version) at a smaller scale — parity is about configuration and version identity, not about matching Production's exact instance count or data volume.
- Any deviation between Staging and Production configuration is treated as a defect to be reconciled, not an accepted permanent difference, since parity is what makes Staging validation (Section 4) a meaningful gate rather than a formality.

---

## 17. Deployment Quality Gates

- Every deployment is subject to the Engineering Quality Gates already fixed in `06_DEVELOPMENT_RULES.md` Section 40 and the phase-level gates in `07_PHASE_DEVELOPMENT_PLAN.md` Section 15 — this document does not introduce a separate gating philosophy, it implements those gates operationally at the infrastructure level (automated test execution in CI, health-check-gated traffic routing, verified rollback readiness before Production promotion).
- No deployment gate is bypassed for release-schedule pressure, consistent with `06_DEVELOPMENT_RULES.md` Section 40 — a failed gate delays the deployment, it never lowers the bar.

---

## 18. Explicit Non-Goals of This Document

- This document does not contain infrastructure-as-code, CI/CD pipeline scripts, Dockerfiles, Kubernetes manifests, or cloud-provider configuration of any kind.
- This document does not select a specific cloud vendor — that selection is a `14_DECISION_LOG.md`-recorded implementation decision evaluated against the criteria in Section 2.
- This document does not define secrets-management tooling or encryption specifics — those are owned by `09_SECURITY_GUIDE.md`.
- This document does not define testing methodology or tooling — that is owned by `10_TESTING_GUIDE.md`.
- This document does not define Git branching mechanics — that is owned by `12_GIT_WORKFLOW.md`.
- This document does not redefine the System Architecture (`02`, already locked) or Database Architecture (`03`, already locked) — it operationalizes their deployment-relevant, deliberately-deferred parameters only.

---

**End of 08_DEPLOYMENT_GUIDE.md**
