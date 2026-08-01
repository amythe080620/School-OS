# 10_TESTING_GUIDE.md
## School OS — Testing Guide

**Document Status:** 🔒 LOCKED — Approved & Ratified as Permanent Project Constitution — Revision 3 (Post Enterprise Testing Readiness Review). No further modification without explicit owner-approved revision request.
**Version:** 1.0
**Status:** LOCKED
**Architecture State:** APPROVED
**Review Status:** APPROVED
**Document Owner:** Chief Enterprise Software Architect
**Authority:** This document implements `01_MASTER_HANDBOOK.md` (LOCKED), `02_SYSTEM_ARCHITECTURE.md` (LOCKED), `03_DATABASE_ARCHITECTURE.md` (LOCKED), `04_API_STANDARDS.md` (LOCKED), `05_UI_UX_DESIGN_SYSTEM.md` (LOCKED), `06_DEVELOPMENT_RULES.md` (LOCKED), `07_PHASE_DEVELOPMENT_PLAN.md` (LOCKED), `08_DEPLOYMENT_GUIDE.md` (LOCKED), and `09_SECURITY_GUIDE.md` (LOCKED). Where any apparent conflict exists, those documents take precedence and this document must be corrected to match them.
**Scope Note:** This document defines testing **governance, standards, methodology, and quality process only**. It contains **no source code, no test code, no SQL, and no automation scripts**. It fills in the testing methodology, tooling approach, and coverage targets that `01`–`09` deliberately deferred to it, while treating the mandatory test categories already fixed in those documents (`04_API_STANDARDS.md` Section 31, `06_DEVELOPMENT_RULES.md` Section 29, `09_SECURITY_GUIDE.md` Sections 6/11/31) as a floor this document builds on, never redefines.

---

## 1. Testing Philosophy

- Testing exists to verify that School OS faithfully implements the locked handbooks (`01`–`09`), not merely that code "runs" — a test suite that passes without exercising tenant isolation, authorization, and validation is not considered a complete test suite under this platform's standards, consistent with `04_API_STANDARDS.md` Section 31.
- Testing is a continuous, integrated activity across the Feature Development Workflow (`06_DEVELOPMENT_RULES.md` Section 34), not a separate phase performed only after implementation — every mandatory test category is written alongside the feature it verifies.
- No feature, endpoint, or phase reaches its Definition of Done (`06_DEVELOPMENT_RULES.md` Section 39) or Exit Criteria (`07_PHASE_DEVELOPMENT_PLAN.md` Section 6) without satisfying the testing requirements this document defines.
- Testing rigor is never relaxed for AI-assisted code, consistent with `06_DEVELOPMENT_RULES.md` Section 38 — generated code is tested to the identical standard as human-written code.

---

## 2. Quality Assurance Strategy

- Quality Assurance (QA) is a shared responsibility across engineering, not a separate gate owned exclusively by a QA function — every engineer and AI coding assistant is responsible for the test categories fixed in `06_DEVELOPMENT_RULES.md` Section 29, with dedicated QA effort layered on top for cross-cutting, exploratory, and acceptance-level verification (Sections 22–25).
- QA strategy is risk-based: testing effort is weighted toward the highest-risk areas first — tenant isolation (Section 19), authentication/authorization (Section 6's security testing), and financial-record integrity (`03_DATABASE_ARCHITECTURE.md` Section 3.6) — consistent with the risk-prioritization principle already fixed in `07_PHASE_DEVELOPMENT_PLAN.md` Section 16.
- QA outcomes (Sections 34) feed back into the Risk Management and Change Management processes (`07_PHASE_DEVELOPMENT_PLAN.md` Sections 16–17), not only into a pass/fail release decision.

---

## 3. Test Pyramid

School OS follows a standard test pyramid, weighting effort toward faster, more numerous lower-level tests:

```
                    ▲
                   ╱ ╲        End-to-End (Section 8) — fewest, slowest,
                  ╱   ╲       highest-confidence, covers full user journeys
                 ╱─────╲
                ╱       ╲     Integration (Section 5) — API contract, service
               ╱         ╲    boundaries, database interaction
              ╱───────────╲
             ╱             ╲  Unit (Section 4) — most numerous, fastest,
            ╱               ╲ business/domain logic in isolation
           ╱─────────────────╲
```

- The pyramid shape is a deliberate cost/confidence tradeoff: unit tests are cheap and fast enough to run on every change (Section 31), while end-to-end tests are reserved for the highest-value user journeys rather than exhaustive coverage at that level.
- Every layer of the pyramid maps to a layer of the Clean Architecture already fixed in `06_DEVELOPMENT_RULES.md` Section 22 — unit tests exercise business/domain logic in isolation (enabled by the Repository Pattern, `06_DEVELOPMENT_RULES.md` Section 23), integration tests exercise the Service/Repository/API boundary, and end-to-end tests exercise the assembled system through real client interaction.

---

## 4. Unit Testing Standards

- Unit tests exercise business/domain logic (Services, per `06_DEVELOPMENT_RULES.md` Section 24) in isolation from the database and HTTP layers, enabled specifically by the Dependency Inversion and Repository Pattern standards already fixed in `06_DEVELOPMENT_RULES.md` Sections 19 and 23.
- Every business rule fixed in `01_MASTER_HANDBOOK.md` and `03_DATABASE_ARCHITECTURE.md` (e.g., tenant-scoping logic, validation rules per `04_API_STANDARDS.md` Section 21) has a corresponding unit test asserting its correct behavior, including negative/edge cases.
- Unit tests are fast and deterministic — no unit test depends on network access, a real database, or wall-clock timing; anything requiring those belongs to Integration or End-to-End testing (Sections 5, 8).

---

## 5. Integration Testing Standards

- Integration tests verify the boundaries between components: Service ↔ Repository ↔ Database, and Core API ↔ Auth Service ↔ Tenant Context Middleware, per the component boundaries fixed in `02_SYSTEM_ARCHITECTURE.md` Section 4.
- Integration tests run against a real (test-scoped) database instance to verify that Row Level Security (`03_DATABASE_ARCHITECTURE.md` Section 5.2) and referential integrity (`03_DATABASE_ARCHITECTURE.md` Section 7) hold under actual query execution, not only in application-layer logic — this is the layer where Multi-Tenant Isolation Testing (Section 19) is primarily exercised.
- Integration tests verify that database migrations (`03_DATABASE_ARCHITECTURE.md` Section 2.8) apply cleanly and that their reverse migrations (`08_DEPLOYMENT_GUIDE.md` Section 10) correctly restore prior schema state.

---

## 6. API Testing Standards

- API tests verify every endpoint against the four mandatory categories already fixed in `04_API_STANDARDS.md` Section 31: contract/schema conformance, authorization (including negative cases per role/tenant/branch), validation, and tenant isolation — this document does not add new mandatory categories, it fixes how they are executed and reported.
- API tests assert the Standard Success and Error Response Formats (`04_API_STANDARDS.md` Sections 8–9) precisely, including status codes, error codes (`04_API_STANDARDS.md` Section 30), and pagination metadata (`04_API_STANDARDS.md` Section 10).
- Idempotency (`04_API_STANDARDS.md` Section 20) is explicitly tested for every endpoint that supports an idempotency key — a retried request is asserted to produce no duplicate side effect, not merely assumed correct from code inspection.
- API tests run against every supported API version concurrently during a deprecation window (`04_API_STANDARDS.md` Section 26), verifying that a deprecated version remains fully functional, not degraded.

---

## 7. UI Testing Standards

- UI tests verify conformance to `05_UI_UX_DESIGN_SYSTEM.md`: correct rendering of Loading/Empty/Error states (`05_UI_UX_DESIGN_SYSTEM.md` Sections 28, 30–31), correct component behavior (Buttons, Forms, Tables, Section 16–19), and correct responsive behavior at the Compact tier at minimum (`05_UI_UX_DESIGN_SYSTEM.md` Section 3).
- UI tests verify that no screen displays data the authenticated user is not authorized to see (`03_DATABASE_ARCHITECTURE.md` Section 5.4) — a UI test that only checks visual rendering without checking data-scope correctness is incomplete.
- UI tests are automated at the component level (isolated rendering/interaction) and validated at the integrated level through End-to-End Testing (Section 8) for full-journey confidence.

---

## 8. End-to-End Testing Standards

- End-to-end (E2E) tests exercise complete user journeys (`05_UI_UX_DESIGN_SYSTEM.md` Section 8) through the real, assembled client and API stack, verifying that the System Architecture's full request flow (`02_SYSTEM_ARCHITECTURE.md` Section 6) works correctly in an integrated environment.
- E2E test scope is prioritized by business criticality: the MVP journeys defined implicitly by `07_PHASE_DEVELOPMENT_PLAN.md` Section 19 (Admission-to-enrollment, Attendance marking, Fee payment, Notification delivery) are covered first and maintained continuously as regression protection (Section 9).
- E2E tests run in an environment representative of Production (Staging, per `08_DEPLOYMENT_GUIDE.md` Section 16's environment parity) — E2E results from a non-representative environment are not considered a reliable release signal.

---

## 9. Regression Testing Strategy

- Every phase's full regression suite (all prior phases' test categories) is re-run before that phase's Exit, exactly as fixed in `07_PHASE_DEVELOPMENT_PLAN.md` Section 8 — this document defines the regression suite's composition (the cumulative union of Unit, Integration, API, UI, and E2E tests from every completed phase), not a new requirement.
- Regression suites grow monotonically — a test is never removed from the regression suite without an explicit, reviewed justification (e.g., the feature it covers was deliberately removed), recorded in `14_DECISION_LOG.md`.
- Regression testing runs automatically on every change via CI/CD (Section 31), not only at phase boundaries, so regressions are caught within minutes of introduction rather than accumulating until a phase-end test run.

---

## 10. Performance Testing

- Performance tests verify that every endpoint category meets the response-time expectations already fixed in `04_API_STANDARDS.md` Section 28 (simple lookup, paginated list, report/aggregation) under realistic, tenant-scale data volumes — not against an empty or trivially small test database.
- Performance testing is conducted at each Future Growth Strategy checkpoint (`03_DATABASE_ARCHITECTURE.md` Section 9) to confirm the platform continues to meet its performance targets as simulated tenant/data volume increases toward the next scale tier.
- Performance regressions (a change that measurably degrades a previously-met performance target) are treated as defects (Section 26), not accepted silently because "the feature still works."

---

## 11. Load Testing

- Load testing verifies platform behavior under expected peak concurrent usage (e.g., start-of-day Attendance marking across many Schools simultaneously, per `08_DEPLOYMENT_GUIDE.md` Section 12's rate-limit rationale) — distinct from Performance Testing's per-request timing focus, Load Testing focuses on sustained concurrent volume.
- Load tests verify the Horizontal Scaling behavior fixed in `02_SYSTEM_ARCHITECTURE.md` Section 16 — that additional stateless service instances are provisioned and absorb load as configured, and that the High-Availability instance floor (`08_DEPLOYMENT_GUIDE.md` Section 11) is never breached under normal peak conditions.
- Load testing specifically verifies per-tenant rate-limiting fairness (`04_API_STANDARDS.md` Section 19) — that one School's peak usage cannot degrade another School's experience, a direct test of the multi-tenant fairness principle in `02_SYSTEM_ARCHITECTURE.md` Section 4.2.

---

## 12. Stress Testing

- Stress testing deliberately exceeds expected peak load to verify the platform degrades gracefully rather than catastrophically, consistent with the Resilience & Fault Tolerance principles already fixed in `02_SYSTEM_ARCHITECTURE.md` Section 16 (timeouts, graceful degradation, fail-closed behavior, blast-radius isolation).
- Stress testing verifies that fail-closed behavior (`02_SYSTEM_ARCHITECTURE.md` Section 16) holds specifically under resource exhaustion — an overloaded system is verified to deny requests safely rather than to leak data or bypass authorization checks under pressure.
- Stress test findings that reveal a fail-open condition anywhere in the system are treated as Severity-1 security findings (`09_SECURITY_GUIDE.md` Section 24), not merely a performance tuning note.

---

## 13. Security Testing

- Security testing implements the mandatory categories already fixed in `09_SECURITY_GUIDE.md`: automated per-change security scanning as part of the Secure Development Lifecycle (`09_SECURITY_GUIDE.md` Section 30), and dedicated annual/pre-Beta penetration testing (`09_SECURITY_GUIDE.md` Section 31) — this document does not redefine those categories, it fixes their integration into the overall test suite composition (Section 3).
- Security testing includes the injection-prevention categories fixed in `09_SECURITY_GUIDE.md` Sections 13–15 (SQL injection, XSS, CSRF) as automated checks run on every change, not only during periodic penetration testing.
- Security test failures (any category) block promotion through the Environment Promotion Path (`08_DEPLOYMENT_GUIDE.md` Section 4) — a security test failure is never treated as a lower-priority finding than a functional test failure.

---

## 14. Accessibility Testing

- Accessibility testing verifies conformance to the WCAG 2.1 AA baseline fixed in `05_UI_UX_DESIGN_SYSTEM.md` Section 34: color contrast, keyboard navigation (`05_UI_UX_DESIGN_SYSTEM.md` Section 35), touch target sizing (`05_UI_UX_DESIGN_SYSTEM.md` Section 36), and correct assistive-technology semantics.
- Accessibility testing combines automated scanning (integrated into CI, Section 31) for mechanically-detectable issues (contrast ratios, missing labels) with periodic manual/assistive-technology testing for issues automated tools cannot reliably detect (logical focus order, meaningful screen-reader narration).
- Accessibility testing is a mandatory category for every UI-facing feature reaching Definition of Done (`06_DEVELOPMENT_RULES.md` Section 39), not an optional or Phase-7-only activity — though Phase 7 (`07_PHASE_DEVELOPMENT_PLAN.md` Section 27.7) additionally performs a consolidated, platform-wide accessibility audit.

---

## 15. Cross-Browser Testing

- Cross-browser testing verifies consistent rendering and functionality across the set of browsers the platform commits to supporting, covering the current and immediately prior major version of each supported browser engine.
- Cross-browser testing prioritizes the browsers most representative of the platform's actual user base (parents, teachers, and administrators, per `01_MASTER_HANDBOOK.md` Section 7 Target Customers), reviewed periodically against real usage data rather than fixed permanently at launch.
- Cross-browser test failures that affect a core user journey (Section 8) block release; failures affecting only a deprecated or low-usage browser are triaged by severity (Section 27) rather than automatically blocking.

---

## 16. Cross-Device Testing

- Cross-device testing verifies the Responsive Breakpoints fixed in `05_UI_UX_DESIGN_SYSTEM.md` Section 3 (Compact, Medium, Expanded, Large) render and behave correctly across representative real device classes, not only browser-based viewport simulation.
- Cross-device testing is weighted toward the Compact tier first, consistent with the Mobile-First Principles (`05_UI_UX_DESIGN_SYSTEM.md` Section 2) — a device-class failure at Compact tier is treated with higher severity than the same failure at Large tier, reflecting where the majority of real usage occurs (`01_MASTER_HANDBOOK.md` Section 15.1).
- Cross-device testing includes verification of Touch Target Standards (`05_UI_UX_DESIGN_SYSTEM.md` Section 36) and Offline UX behavior (`05_UI_UX_DESIGN_SYSTEM.md` Section 32) under real, variable network conditions, not only simulated ideal connectivity.

---

## 17. Mobile Testing

- Mobile testing is a specific, elevated-priority subset of Cross-Device Testing (Section 16), reflecting the Mobile-First Philosophy's status as a foundational, non-negotiable product principle (`01_MASTER_HANDBOOK.md` Section 15.1) rather than one device class among equals.
- Mobile testing verifies performance under constrained network conditions (`05_UI_UX_DESIGN_SYSTEM.md` Section 44 Performance UX Guidelines) — simulated slow/unstable connections are a standard, not exceptional, test condition.
- No feature is considered to have passed testing if it works only on desktop and merely "loads" on mobile — mobile testing verifies full functional and visual parity with the Mobile-First design intent (`05_UI_UX_DESIGN_SYSTEM.md` Section 2), consistent with `01_MASTER_HANDBOOK.md` Section 16's Quality Standards.

---

## 18. Database Testing

- Database testing verifies the standards and integrity rules fixed in `03_DATABASE_ARCHITECTURE.md`: foreign key enforcement (Section 2.3), tenant-scoped uniqueness constraints (Section 7.1), cascading rules (Section 7.2), and the Soft Delete Strategy (Section 2.6) — every constraint fixed in that document has a corresponding test asserting it is actually enforced at the database layer, not only assumed from schema definition.
- Database testing verifies migration correctness bidirectionally (Section 5): every migration applies cleanly, and every reverse migration correctly restores prior state, tested as part of Integration Testing (Section 5) on every schema change.
- Database testing verifies query performance against the Index Strategy (`03_DATABASE_ARCHITECTURE.md` Section 6.1) — a new query pattern that would require a full-table scan against a tenant-scale table is caught here before it reaches Production.

---

## 19. Multi-Tenant Isolation Testing

- Multi-tenant isolation testing is a **first-class, mandatory category for every feature that touches School- or Branch-owned data**, exactly as fixed in `04_API_STANDARDS.md` Section 31 and `06_DEVELOPMENT_RULES.md` Section 29 — this document elevates it to its own dedicated section given its centrality to the platform's commercial and security model (`01_MASTER_HANDBOOK.md` Section 5, `09_SECURITY_GUIDE.md` Section 5).
- Isolation testing is explicitly adversarial: tests actively attempt cross-tenant access (as an authenticated User of School A, attempt to read/write School B's data) at every layer — API, Service, and directly against the database to verify Row Level Security (`03_DATABASE_ARCHITECTURE.md` Section 5.2) holds even if application-layer logic were bypassed.
- Isolation testing covers Branch-level scoping (`03_DATABASE_ARCHITECTURE.md` Section 1.4) with the same rigor as School-level isolation — a Branch-scoped role's inability to see another Branch's data within the same School is tested as thoroughly as cross-School isolation.
- Any isolation test failure, regardless of how it is discovered (dedicated testing, code review, or production monitoring per `09_SECURITY_GUIDE.md` Section 22), is treated as a Severity-1 security incident (`09_SECURITY_GUIDE.md` Section 24), never a routine bug.

---

## 20. Backup & Recovery Testing

- Backup and recovery testing verifies that the Backup Strategy fixed in `08_DEPLOYMENT_GUIDE.md` Section 7 actually produces restorable backups — consistent with the "an unverified backup is not a satisfied requirement" principle in `03_DATABASE_ARCHITECTURE.md` Section 8, this testing is the mechanism that provides that verification.
- Recovery testing exercises both the platform-wide restore path and the specialized single-tenant restore procedure (`08_DEPLOYMENT_GUIDE.md` Section 9), confirming each preserves referential integrity and tenant isolation exactly as `03_DATABASE_ARCHITECTURE.md` Section 8 requires.
- Recovery testing is measured against the numeric RPO/RTO targets fixed in `08_DEPLOYMENT_GUIDE.md` Section 8 (15-minute RPO, 4-hour RTO) — a test restore that technically succeeds but exceeds these targets is treated as a failed test.

---

## 21. Disaster Recovery Testing

- Disaster Recovery (DR) testing implements the quarterly cadence already fixed in `08_DEPLOYMENT_GUIDE.md` Section 9 — this document fixes the testing methodology: a full platform-wide restore exercised against an isolated environment (never directly against Production), validated against RPO/RTO (Section 20).
- DR testing verifies the security properties of a restored system hold exactly as fixed in `09_SECURITY_GUIDE.md` Section 32 — encryption, RLS enforcement, and access controls are explicitly re-verified against the restored environment, not assumed to have survived the restore process unchanged.
- DR test results, including any gap between actual and target RPO/RTO, are logged in `14_DECISION_LOG.md` with corrective action, consistent with `08_DEPLOYMENT_GUIDE.md` Section 9's existing requirement.

---

## 22. User Acceptance Testing (UAT)

- UAT verifies that completed features satisfy real business needs from the perspective of representative end users (School Owners, Administrators, Teachers, Parents), distinct from the technical correctness already verified by Sections 4–18 — UAT asks "is this useful and usable," not only "is this correct."
- UAT is performed at minimum at the conclusion of each MVP-contributing phase (`07_PHASE_DEVELOPMENT_PLAN.md` Phases 1–4) and is a required input to that phase's Review Gate (`07_PHASE_DEVELOPMENT_PLAN.md` Section 9), and again during the Beta Release (`07_PHASE_DEVELOPMENT_PLAN.md` Section 20) with real pilot Schools.
- UAT findings that reveal a genuine usability defect (not a design-system violation, which is caught earlier by Section 7) are triaged through the Bug Lifecycle (Section 26) like any other defect.

---

## 23. Smoke Testing

- Smoke tests are a small, fast subset of the regression suite (Section 9) verifying that the platform's most critical paths (authentication, tenant resolution, core navigation) function at all — smoke testing answers "is this build worth testing further," not "is this build correct."
- Smoke tests run automatically immediately after every deployment to any environment (`08_DEPLOYMENT_GUIDE.md` Section 4), including Development, and a smoke test failure halts further promotion immediately rather than allowing a broken build to reach Staging or Production.

---

## 24. Sanity Testing

- Sanity testing is a focused, manual or lightly-automated check confirming that a specific fix or change behaves as intended in a realistic environment, performed after a Bug Fix (`06_DEVELOPMENT_RULES.md` Section 35) and before that fix is considered ready for the regular regression suite to absorb it.
- Sanity testing is narrower than Smoke Testing (Section 23) — it targets the specific area a change affected, not the platform's overall critical-path health.

---

## 25. Release Readiness Testing

- Release Readiness Testing is a consolidated gate performed immediately before any Production promotion (`08_DEPLOYMENT_GUIDE.md` Section 4), confirming: the full regression suite passes (Section 9), Smoke Tests pass in Staging (Section 23), no open Critical or High severity defects remain unresolved (Section 27), and Rollback readiness is verified (`08_DEPLOYMENT_GUIDE.md` Section 10).
- Release Readiness Testing is the operational implementation of the Pre-Deployment Quality Gate already fixed in `06_DEVELOPMENT_RULES.md` Section 40 and `07_PHASE_DEVELOPMENT_PLAN.md` Section 15 — this document does not introduce a new gate, it defines what satisfying that gate requires in testing terms.
- Release Readiness sign-off is recorded (`14_DECISION_LOG.md` where the release constitutes a phase completion, per `07_PHASE_DEVELOPMENT_PLAN.md` Section 14) and is a named precondition for the Owner/designated-approver sign-off already fixed in `08_DEPLOYMENT_GUIDE.md` Section 4.

---

## 26. Bug Lifecycle

Every defect moves through a fixed lifecycle: **Reported → Triaged (Severity/Priority assigned, Section 27) → Assigned → In Progress → Fixed → Verified (Sanity Testing, Section 24) → Closed.** A defect found via automated testing enters this lifecycle identically to one found via manual QA or production monitoring (`09_SECURITY_GUIDE.md` Section 22) — the discovery channel does not change the process.

- No defect skips Triage — every reported issue is assigned a Severity and Priority (Section 27) before work begins, so effort is allocated deliberately rather than reactively.
- A defect is not moved to Closed until it has passed Verification (Section 24) confirming the fix actually resolves the reported behavior — a code change alone does not close a defect.
- Every non-trivial bug fix includes a regression test (`06_DEVELOPMENT_RULES.md` Section 35) added to the permanent suite (Section 9) before the defect can be Closed, preventing silent recurrence.

---

## 27. Defect Severity & Priority

Severity (technical/business impact) and Priority (urgency of remediation) are tracked as distinct dimensions, since a low-frequency issue can still be severe, and a severe issue is not always the most urgent to fix immediately if a workaround exists.

| Severity | Definition | Examples |
|---|---|---|
| **Critical** | Cross-tenant data exposure, data loss/corruption, authentication/authorization bypass, or complete unavailability | Any finding matching `09_SECURITY_GUIDE.md` Section 24 Severity-1 criteria |
| **High** | Core business workflow broken for a significant user population, with no workaround | Attendance marking fails platform-wide; Payment recording fails |
| **Medium** | A feature is degraded or a workaround exists | A report renders incorrectly; a non-critical form validation is too strict |
| **Low** | Cosmetic or minor usability issue with no functional impact | A spacing inconsistency per `05_UI_UX_DESIGN_SYSTEM.md` Section 11 |

- **Critical** severity defects are remediated immediately, following the same urgency as `09_SECURITY_GUIDE.md` Section 28's Critical/High vulnerability remediation windows (7 days) where the defect is security-adjacent, or faster where it affects live data integrity.
- Priority is assigned independently of Severity based on business context (affected tenant count, proximity to a release, availability of a workaround) and is re-evaluated if that context changes.

---

## 28. Test Data Management

- Test data is synthetic or properly anonymized in every environment below Production (Development, Staging, per `02_SYSTEM_ARCHITECTURE.md` Section 15 and `08_DEPLOYMENT_GUIDE.md` Section 3) — real tenant data is never used for testing purposes outside Production itself.
- Test data is structured to exercise realistic multi-tenant scenarios: multiple Schools, multiple Branches per School, and representative data volume at each Future Growth Strategy tier (`03_DATABASE_ARCHITECTURE.md` Section 9), so tenant-isolation and performance testing (Sections 10, 19) are exercised against realistic conditions, not a trivial single-tenant dataset.
- Test data provisioning is automated and repeatable, refreshed at least **weekly in Staging**, and immediately following any database migration reaching Staging (`08_DEPLOYMENT_GUIDE.md` Section 4), so Staging data does not grow stale or diverge from a representative shape over time, consistent with the Environment Parity principle (`08_DEPLOYMENT_GUIDE.md` Section 16).

---

## 29. Test Environment Strategy

- Testing occurs across the environment chain already fixed in `02_SYSTEM_ARCHITECTURE.md` Section 15 and `08_DEPLOYMENT_GUIDE.md` Section 3: Unit and Integration tests run in Development/CI (Section 31); API, UI, E2E, Performance, Load, and Security tests run primarily in Staging; Smoke Testing (Section 23) runs in every environment immediately post-deployment.
- Staging's environment parity with Production (`08_DEPLOYMENT_GUIDE.md` Section 16) is what makes Staging test results a reliable predictor of Production behavior — any parity gap is treated as a testing-infrastructure defect requiring remediation, not an accepted permanent limitation.
- Dedicated, isolated environments are used for Disaster Recovery Testing (Section 21) and Penetration Testing (`09_SECURITY_GUIDE.md` Section 31), consistent with those documents' existing requirement that such testing never runs directly against Production.

---

## 30. Test Automation Strategy

- Every mandatory test category (Sections 4–8, 19) is automated wherever technically feasible — manual testing is reserved for categories that inherently require human judgment (UAT, Section 22; exploratory Accessibility testing, Section 14) or are impractical to fully automate (some Cross-Device testing, Section 16).
- Automation follows the Test Pyramid's cost/confidence logic (Section 3): the highest volume of automated tests exists at the Unit level, with automation investment decreasing (and manual/exploratory testing increasing proportionally) toward the E2E level.
- Automated tests are maintained with the same rigor as production code — a flaky or frequently-skipped automated test is treated as a defect in the test suite itself (Section 26), never silently ignored or disabled without a tracked remediation plan.

---

## 31. CI/CD Testing Integration

- Every code change triggers the CI pipeline fixed in `08_DEPLOYMENT_GUIDE.md` Section 5, which executes, at minimum: Unit tests, Integration tests, API contract tests, static analysis and security scanning (`09_SECURITY_GUIDE.md` Section 30), and Smoke Tests (Section 23) against the resulting build.
- A failed test at any stage blocks promotion to the next environment (`08_DEPLOYMENT_GUIDE.md` Section 4) — no failing test is bypassed or marked "will fix later" to unblock a promotion, consistent with the Quality Gates discipline (Section 33).
- Full Regression, Performance, Load, and Accessibility suites (Sections 9–10, 14) run on a defined cadence (e.g., on every promotion to Staging) rather than on every single Development commit, balancing thoroughness against CI pipeline speed — the exact cadence is a tooling-configuration decision recorded in `14_DECISION_LOG.md`, bound by the requirement that no phase or release proceeds without these suites having run and passed.

---

## 32. Coverage Standards

- Code coverage (the proportion of business/domain logic exercised by automated tests, Section 4) is tracked continuously, with layer-specific minimum thresholds: **80% line coverage for Service-layer business logic** (`06_DEVELOPMENT_RULES.md` Section 24), **75% line coverage for Repository-layer data-access logic** (`06_DEVELOPMENT_RULES.md` Section 23), **70% coverage for shared/reusable UI components** (`05_UI_UX_DESIGN_SYSTEM.md` Section 43), and **100% coverage of the mandatory API test categories** (Section 6) for every endpoint reaching "Active" lifecycle status (`04_API_STANDARDS.md` Section 27).
- Background Job Workers (`02_SYSTEM_ARCHITECTURE.md` Section 4.6) follow the Service-layer threshold (80%), since their business logic is held to the same correctness and idempotency standard (`04_API_STANDARDS.md` Section 20) as synchronous request handling.
- Coverage is a **floor, not a target** — a change that meets the coverage percentage but omits a test for its actual critical business logic (e.g., a tenant-scoping check) is treated as inadequately tested regardless of its aggregate coverage number, consistent with the substance-over-metric principle in Section 34.
- Coverage regressions (a change that lowers overall coverage below the fixed threshold) block promotion (Section 31) exactly as a failing test would.

---

## 33. Quality Gates

- Testing implements the Engineering Quality Gates already fixed in `06_DEVELOPMENT_RULES.md` Section 40 and `07_PHASE_DEVELOPMENT_PLAN.md` Section 15 at the testing-execution level: pre-merge (Sections 4–6 pass), pre-deployment (Release Readiness Testing, Section 25), pre-phase-completion (full regression, UAT, and phase-specific Acceptance Criteria per `07_PHASE_DEVELOPMENT_PLAN.md` Section 27 all pass).
- No Quality Gate is bypassed for schedule pressure, consistent with the binding rule already established in `06_DEVELOPMENT_RULES.md` Section 40 — a failed test suite delays the merge, deployment, or phase; it never lowers the bar.
- Quality Gate criteria are identical regardless of team size or release urgency — there is no "expedited" path that skips mandatory test categories, including for emergency Production fixes, which still require at minimum Sanity Testing (Section 24) and Smoke Testing (Section 23) before deployment, per the emergency-change discipline in `07_PHASE_DEVELOPMENT_PLAN.md` Section 17.

---

## 34. Testing Metrics & Reporting

- Testing health is tracked continuously: coverage (Section 32), test suite pass/fail trends, defect discovery rate by Severity (Section 27), defect escape rate (defects found in Production that should have been caught earlier), and regression suite execution time (informing CI/CD cadence decisions, Section 31).
- Metrics are reported per phase (`07_PHASE_DEVELOPMENT_PLAN.md` Section 14 Documentation Requirements) and reviewed as a standing input to each Phase Review Gate (`07_PHASE_DEVELOPMENT_PLAN.md` Section 9), not collected passively without action.
- Metrics inform process improvement, not individual performance evaluation — a rising defect-escape rate triggers a review of testing methodology (this document) and process, consistent with the substance-over-metric principle guiding Coverage Standards (Section 32), rather than being used punitively.

---

## 35. Future Testing Roadmap

- **Near-term (post-Version 1.0):** expand automated Accessibility and Cross-Device test coverage as new UI components are built out across Phases 2–6 (`07_PHASE_DEVELOPMENT_PLAN.md`); formalize UAT participant recruitment ahead of the Beta Release (`07_PHASE_DEVELOPMENT_PLAN.md` Section 20).
- **Mid-term:** introduce continuous, automated Load Testing against Staging on a fixed schedule as tenant count grows toward the ~100-School tier (`03_DATABASE_ARCHITECTURE.md` Section 9), rather than only ahead of major releases.
- **Long-term:** re-evaluate test infrastructure capacity (parallel test execution, environment provisioning speed) at each Future Growth Strategy stage transition, consistent with the same review cadence already established for RPO/RTO (`08_DEPLOYMENT_GUIDE.md` Section 8) and secrets rotation (`09_SECURITY_GUIDE.md` Section 17).
- Any roadmap item that would change a mandatory test category or Quality Gate fixed in this document follows the same handbook-amendment process as any other locked-document change (`01_MASTER_HANDBOOK.md` Section 19).

---

## 36. Explicit Non-Goals of This Document

- This document does not contain source code, test code, SQL, or automation scripts of any kind.
- This document does not name a specific testing framework, tool, or vendor — tooling selection is an implementation decision recorded in `14_DECISION_LOG.md`, evaluated against the standards fixed here.
- This document does not redefine the mandatory test categories already fixed in `04_API_STANDARDS.md` Section 31, `06_DEVELOPMENT_RULES.md` Section 29, or `09_SECURITY_GUIDE.md` Sections 6/11/31 — it integrates and operationalizes them.
- This document does not define CI/CD pipeline configuration or infrastructure — that is owned by `08_DEPLOYMENT_GUIDE.md` Section 5.
- This document does not define Git branching or commit mechanics — that is owned by `12_GIT_WORKFLOW.md`.

---

**End of 10_TESTING_GUIDE.md**
