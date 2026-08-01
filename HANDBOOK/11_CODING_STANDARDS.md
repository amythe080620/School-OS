# 11_CODING_STANDARDS.md
## School OS — Coding Standards

**Document Status:** Draft — Revision 2 (Post Enterprise Coding Self-Review) — Pending Owner Approval
**Version:** 0.1 (Draft)
**Status:** DRAFT
**Architecture State:** PENDING REVIEW
**Document Owner:** Chief Enterprise Software Architect
**Authority:** This document implements `01_MASTER_HANDBOOK.md` (LOCKED) through `10_TESTING_GUIDE.md` (LOCKED). Where any apparent conflict exists, those documents take precedence and this document must be corrected to match them.
**Scope Note:** This document defines code-level **coding standards, engineering practices, quality rules, and governance only**. It contains **no source code, no SQL, no APIs, and no implementation examples**. Where a topic in this document overlaps with a principle already fixed in `06_DEVELOPMENT_RULES.md` (SOLID, DRY, KISS, project structure, error handling, logging, validation, configuration, dependency management, code review, documentation, security, performance, reusability, AI-assisted development, refactoring, technical debt), this document does not restate that principle — it operationalizes it at the mechanical, code-level layer (exact naming syntax, formatting rules, complexity thresholds, tooling configuration standards) that `06` deliberately left at the level of philosophy and workflow. `06_DEVELOPMENT_RULES.md` governs *how engineering work proceeds*; this document governs *what the code itself must look like*.

---

## 1. Coding Philosophy

- Code is written once and read many times — every standard in this document exists to make code predictable to the next reader, human or AI, consistent with the Coding Philosophy already fixed in `01_MASTER_HANDBOOK.md` Section 15.7 and `06_DEVELOPMENT_RULES.md` Section 1.
- This document is the binding, code-level companion to `06_DEVELOPMENT_RULES.md` — every rule here is written to be mechanically checkable (by a linter, static analyzer, or code reviewer following a checklist), not left to individual interpretation.
- No engineer or AI coding assistant deviates from this document for local convenience; a genuine improvement to a standard fixed here follows the same handbook-amendment process as any other locked-document change (`01_MASTER_HANDBOOK.md` Section 19).

---

## 2. Clean Code Principles

- Functions and methods do one thing, named so their behavior is predictable without reading their body — a function whose name requires a paragraph of explanation is a signal to split or rename it.
- Nesting depth is kept shallow (early returns and guard clauses preferred over deeply nested conditionals) so control flow is scannable at a glance.
- Comments explain **why**, never **what** — code that requires a comment to explain what it does is rewritten to be self-explanatory; a comment is reserved for non-obvious business rationale (e.g., why a specific tenant-isolation check is structured a certain way) that the code itself cannot express.
- Magic numbers and strings are never hardcoded inline where a named constant would communicate intent — this applies with particular force to the numeric parameters already fixed elsewhere in the handbook (e.g., pagination defaults per `04_API_STANDARDS.md` Section 10, coverage thresholds per `10_TESTING_GUIDE.md` Section 32), which are defined once as named constants and referenced, never re-typed as bare literals at each use site.

---

## 3. SOLID Principles

The five SOLID principles are fixed as binding architectural rules in `06_DEVELOPMENT_RULES.md` Section 19. This document adds the code-level enforcement mechanism: SOLID violations (a class/module with multiple unrelated responsibilities, a concrete dependency where an abstraction was warranted) are checked as part of Code Review (Section 24) using a fixed checklist derived directly from `06_DEVELOPMENT_RULES.md` Section 19, and are flagged by static analysis (Section 33) wherever mechanically detectable (e.g., excessive class/module size as a Single-Responsibility proxy metric, per Section 32).

---

## 4. DRY Principles

The Don't-Repeat-Yourself principle is fixed in `06_DEVELOPMENT_RULES.md` Section 20. At the code level, duplication is mechanically flagged by static analysis (Section 33) when a code block exceeds a minimum duplicated-token threshold across the codebase; a flagged duplication is resolved by extraction to a shared location (`06_DEVELOPMENT_RULES.md` Section 18) or explicitly justified as *knowledge* duplication rather than *code* duplication (`06_DEVELOPMENT_RULES.md` Section 20) in the Code Review (Section 24) discussion — a flagged duplication is never silently ignored without one of these two resolutions.

---

## 5. KISS Principles

The Keep-It-Simple principle is fixed in `06_DEVELOPMENT_RULES.md` Section 21. At the code level, simplicity is measured through Cyclomatic Complexity (Section 32) — a function or method exceeding the fixed complexity threshold is a KISS violation flagged for simplification, regardless of whether it is otherwise "working," since untested complexity is exactly where defects and tenant-isolation mistakes hide.

---

## 6. YAGNI Principles

- "You Aren't Gonna Need It" — code is written to satisfy the currently-approved scope (`01_MASTER_HANDBOOK.md` Section 13, `07_PHASE_DEVELOPMENT_PLAN.md`'s current phase) only; speculative abstraction, unused configuration flags, or generalized code paths built "in case a future phase needs it" are not permitted without that future need already being an approved, scheduled requirement.
- YAGNI is not a license to under-build required flexibility already fixed elsewhere in the handbook (e.g., the multi-tenant, Branch-aware data model is required now, per `03_DATABASE_ARCHITECTURE.md`, not a speculative future concern) — YAGNI applies to genuinely speculative work, never to already-approved architectural requirements.
- Code review (Section 24) explicitly checks for YAGNI violations: unused parameters, dead code paths, and configuration options with no current caller are flagged and removed rather than retained "for later."

---

## 7. Naming Conventions

- **Variables and functions/methods:** `camelCase`, consistent across the codebase — a variable holding a School's identifier is named recognizably and consistently (e.g., matching the entity terminology fixed in `03_DATABASE_ARCHITECTURE.md` Section 2 Glossary) everywhere it appears.
- **Classes, interfaces, and types:** `PascalCase`.
- **Constants:** `UPPER_SNAKE_CASE` for genuinely fixed, compile-time constants (e.g., a named coverage threshold per Section 2); ordinary immutable local values use standard `camelCase` and are not artificially promoted to constant-casing.
- **Booleans:** prefixed with a predicate word (`is`, `has`, `can`, `should`) so their meaning is unambiguous without reading their usage (e.g., a flag representing an active subscription per `01_MASTER_HANDBOOK.md` Section 6 is named as a clear predicate, not an ambiguous noun).
- **Business terminology alignment:** every name representing a business concept uses the exact terminology fixed in `01_MASTER_HANDBOOK.md` Section 2 (Glossary) and `03_DATABASE_ARCHITECTURE.md` Section 3 — "Tenant," "School," "Branch," "Enrollment," etc. are never renamed, abbreviated, or given synonyms in code, so a search for a business concept reliably finds every place it's implemented.
- Abbreviations are avoided except for a short, explicitly documented allow-list of universally understood terms (e.g., `id`, `url`, `api`) — no ad hoc abbreviation is introduced without addition to that allow-list.

---

## 8. Project Structure Standards

This document's naming conventions (Section 7) apply within the project structure already fixed in `06_DEVELOPMENT_RULES.md` Section 2 — this document does not redefine structure, it fixes that every file and folder within that structure is named per Sections 9–10 below, with no exceptions.

---

## 9. File Naming Standards

- Source file names use the same casing as their primary exported entity: a file exporting a single `PascalCase` class/component is named in `PascalCase` matching that entity; a file exporting utility functions is named in `camelCase` or `kebab-case` consistently within its category (the exact per-category convention is fixed once at project initialization and applied with zero exceptions thereafter).
- Test files are named identically to the file they test, with a fixed, consistent suffix/prefix marking them as tests, so a test's corresponding implementation file is discoverable without tooling.
- File names never include redundant type suffixes that duplicate what the folder location (`06_DEVELOPMENT_RULES.md` Section 4) already communicates (e.g., a Service file within a `services` folder does not additionally need a redundant naming pattern the folder structure already makes clear) — naming and folder structure work together, not redundantly.

---

## 10. Folder Naming Standards

- Folder names use `kebab-case`, lowercase, consistently across the entire monorepo (`06_DEVELOPMENT_RULES.md` Section 3).
- Folder names reflect the Business Module or technical layer they contain (`06_DEVELOPMENT_RULES.md` Section 7), using the exact terminology fixed in `01_MASTER_HANDBOOK.md` Section 14 — a folder containing Attendance-module code is named recognizably after "attendance," never an internal codename.
- No folder name is pluralized inconsistently with sibling folders — the singular/plural convention is fixed once and applied uniformly (mirroring the database naming consistency already required in `03_DATABASE_ARCHITECTURE.md` Section 2.1).

---

## 11. Module Standards

- Every module (`06_DEVELOPMENT_RULES.md` Section 7) exposes a single, well-defined public interface (an explicit export surface); internal implementation details are never imported directly by other modules, even where a language's tooling would technically permit it — module boundaries are enforced by convention and, where the tooling allows, by lint rule (Section 34).
- Circular dependencies between modules are prohibited and are checked by static analysis (Section 33) as part of CI (`08_DEPLOYMENT_GUIDE.md` Section 5) — a circular dependency is treated as a build-blocking error, not a warning.
- A module's public interface changes are treated with the same versioning discipline as the Shared Internal Packages already fixed in `06_DEVELOPMENT_RULES.md` Section 33 — a breaking change to a module's exports is deliberate and reviewed, never incidental.

---

## 12. Component Standards

- Frontend components follow the naming, reusability, and state-documentation standards already fixed in `05_UI_UX_DESIGN_SYSTEM.md` Sections 15 and 43, and `06_DEVELOPMENT_RULES.md` Section 6 — this document adds that every component's file exposes exactly one primary component per file (matching the file-naming standard in Section 9), with any tightly-coupled sub-components colocated in the same folder, never scattered.
- Component props/inputs are explicitly typed (Section 17) with no untyped or "any"-typed props permitted for a shared, reusable component (`05_UI_UX_DESIGN_SYSTEM.md` Section 43) — a shared component's contract is as strictly defined as an API contract (`04_API_STANDARDS.md`).
- Components never embed business logic that belongs in the Service layer (`06_DEVELOPMENT_RULES.md` Section 24) — a component's responsibility is presentation and interaction (`02_SYSTEM_ARCHITECTURE.md` Section 4.1), consistent with the Client Layer's fixed responsibility boundary.

---

## 13. API Coding Standards

- Every endpoint's implementation matches its approved contract in `04_API_STANDARDS.md` exactly — URL/resource naming (`04_API_STANDARDS.md` Section 3–4), HTTP methods (Section 5), and response envelopes (Sections 8–9) are implemented character-for-character as specified, with automated contract tests (`10_TESTING_GUIDE.md` Section 6) verifying this at the code level.
- Endpoint handler code contains no business logic — it delegates immediately to the Service layer (`06_DEVELOPMENT_RULES.md` Section 24), limiting the handler's own responsibility to request parsing, calling the Service, and formatting the response per the fixed envelope.
- Every endpoint handler explicitly documents its required Role/Permission (`04_API_STANDARDS.md` Section 15) in its code-level documentation (Section 25), so the authorization requirement is visible at the point of implementation, not only in the separate API documentation artifact.

---

## 14. Backend Coding Standards

- Backend code strictly follows the Clean Architecture layering already fixed in `06_DEVELOPMENT_RULES.md` Section 22: a Controller/API layer never directly imports a Repository (Section 15), and a Repository never contains business logic (`06_DEVELOPMENT_RULES.md` Section 23) — these boundaries are enforced by the Module Standards (Section 11) and checked in Code Review (Section 24).
- Backend code is written to be stateless per instance (`02_SYSTEM_ARCHITECTURE.md` Section 15) — no backend code stores durable, request-spanning state in module-level or process-level variables.
- Every backend function that performs a data-access operation explicitly threads the resolved tenant context (`03_DATABASE_ARCHITECTURE.md` Section 1.3) through its parameters or an established context-passing convention — a data-access function is never written in a way that makes it possible to accidentally omit tenant scoping.

---

## 15. Frontend Coding Standards

- Frontend code strictly separates presentation (components, Section 12), state management (`06_DEVELOPMENT_RULES.md` Section 12), and API interaction (a dedicated client/service layer consuming `04_API_STANDARDS.md` contracts) — a component never issues a raw network call directly.
- Frontend code implements every applicable standard in `05_UI_UX_DESIGN_SYSTEM.md` at the code level: design tokens (`05_UI_UX_DESIGN_SYSTEM.md` Section 42) are consumed via their defined mechanism, never hardcoded; Loading/Empty/Error states (`05_UI_UX_DESIGN_SYSTEM.md` Sections 28, 30–31) are implemented for every asynchronous view, with no exceptions.
- Frontend code is written mobile-first at the implementation level (`05_UI_UX_DESIGN_SYSTEM.md` Section 2) — styling and layout logic is authored for the Compact tier first, with larger-tier behavior added as a progressive enhancement in the same component, never as a separate, divergent implementation.

---

## 16. Database Coding Standards

- All data-access code goes through the Repository Pattern (`06_DEVELOPMENT_RULES.md` Section 23) exclusively — no business or presentation-layer code constructs a database query directly, consistent with the SQL Injection Prevention standard already fixed in `09_SECURITY_GUIDE.md` Section 13.
- Database queries are written to use the indexes already fixed in `03_DATABASE_ARCHITECTURE.md` Section 6.1 — a query pattern that would force a full-table scan on a tenant-scale table is treated as a code-review-blocking defect (Section 24), not a performance item to revisit later.
- Migration code (`03_DATABASE_ARCHITECTURE.md` Section 2.8) is written with an explicit, tested reverse/rollback path as a hard requirement, not an optional addition — a migration without a working reverse migration does not pass Code Review.

---

## 17. TypeScript Standards

**Assumption note:** no locked document (`01`–`10`) has formally selected an implementation language; this section states the standards that apply on the presumption that TypeScript is adopted for its static type-safety benefits (a natural fit for the strictly-typed API contracts in `04_API_STANDARDS.md` and the Repository Pattern in `06_DEVELOPMENT_RULES.md` Section 23). Formal language/stack selection remains a `14_DECISION_LOG.md`-recorded decision; if a different language is ultimately selected, this section is superseded by an equivalent section for that language through the standard handbook-amendment process (`01_MASTER_HANDBOOK.md` Section 19).

- Strict type-checking mode is enabled platform-wide with no per-file opt-outs — the `any` type is prohibited except in a narrow, explicitly justified set of interop boundaries (e.g., a third-party library with no type definitions), each instance documented inline with the reason.
- Every API request/response shape (`04_API_STANDARDS.md`) and every database entity (`03_DATABASE_ARCHITECTURE.md` Section 3) has a corresponding explicit type/interface, shared between backend and frontend through the monorepo's shared packages (`06_DEVELOPMENT_RULES.md` Section 3) — a type is defined once and imported everywhere it's needed, never redefined divergently per consumer.
- Type definitions for business entities use the exact naming fixed in Section 7 and `03_DATABASE_ARCHITECTURE.md` Section 3 — a type representing a Student is named `Student`, not a synonym or abbreviation.

---

## 18. Error Handling Standards

The error-handling layering (API, Service, Frontend) is fixed in `06_DEVELOPMENT_RULES.md` Section 13. At the code level: every function that can fail declares its failure modes explicitly through its type signature (Section 17) or a documented exception contract — a function is never written to fail silently (swallowing an error with no propagation or logging) anywhere in the codebase. Every catch/error-handling block either handles the error meaningfully, re-throws it with added context, or logs it (Section 19) — an empty catch block is a Code Review-blocking defect with no exceptions.

---

## 19. Logging Standards

The logging strategy (structured, tenant-aware, no plaintext sensitive data) is fixed in `06_DEVELOPMENT_RULES.md` Section 14 and `09_SECURITY_GUIDE.md` Section 21. At the code level: logging calls use a shared, centrally-configured logging utility exclusively — no code path uses ad hoc console/print-style output in any environment above Development, and even in Development, ad hoc output is discouraged in favor of the same shared utility so log format stays consistent across environments (`08_DEPLOYMENT_GUIDE.md` Section 16).

---

## 20. Validation Standards

The layered validation approach (API → Service → Database constraint) is fixed in `04_API_STANDARDS.md` Section 21 and `06_DEVELOPMENT_RULES.md` Section 25. At the code level: validation rules are defined once per entity/resource using a shared validation schema/library, imported by every layer and every client that needs it (Section 17's shared-type principle extended to validation rules) — a validation rule is never re-implemented with slightly different logic in two places.

---

## 21. Configuration Standards

The externalized-configuration principle is fixed in `06_DEVELOPMENT_RULES.md` Section 15. At the code level: configuration is accessed through a single, typed configuration-access module — no code reads a raw environment variable or configuration file directly outside that module, ensuring configuration access is type-checked (Section 17) and centrally auditable.

---

## 22. Environment Variable Standards

The environment-variable principles (deployment-specific values only, consistent naming, no committed secrets) are fixed in `06_DEVELOPMENT_RULES.md` Section 16. At the code level: every environment variable consumed by the application is declared in a single, version-controlled schema/manifest (validated at application startup, failing fast if a required variable is missing or malformed) — an environment variable is never referenced ad hoc in code without that central declaration.

---

## 23. Dependency Management Standards

The dependency-evaluation and version-pinning principles are fixed in `06_DEVELOPMENT_RULES.md` Section 17. At the code level: dependency versions are locked via a committed lockfile, reviewed as part of every Code Review (Section 24) that changes it, and every new dependency addition is accompanied by a brief, recorded justification (feeding `06_DEVELOPMENT_RULES.md` Section 17's evaluation criteria) rather than added silently.

---

## 24. Code Review Standards

Code Review's process, participation, and escalation rules are fixed in `06_DEVELOPMENT_RULES.md` Section 30. This document supplies the code-level checklist every review applies, drawn directly from the sections above: naming (Section 7), SOLID/DRY/KISS/YAGNI adherence (Sections 3–6), layering boundaries (Sections 13–16), type safety (Section 17), error handling and logging (Sections 18–19), and security coding standards (Section 27) — a review that does not check this list is incomplete, consistent with `06_DEVELOPMENT_RULES.md` Section 30's requirement that reviews check handbook conformance, not only local style.

---

## 25. Documentation Standards

The module/Service/Repository/endpoint documentation requirements are fixed in `06_DEVELOPMENT_RULES.md` Section 31 and `04_API_STANDARDS.md` Section 25. At the code level: every publicly-exported function, class, and type includes a structured doc-comment (consistent format platform-wide) stating its purpose, parameters, return value, and any thrown/returned error conditions (Section 18) — internal, non-exported implementation detail is documented only where its logic is genuinely non-obvious (Section 2's "why, not what" principle).

---

## 26. Performance Coding Standards

The performance-development principles (query optimization, pagination-by-default, background-job offloading) are fixed in `06_DEVELOPMENT_RULES.md` Section 27. At the code level: any loop or iteration over a collection that could grow to tenant-scale size is reviewed for algorithmic complexity (Section 32) before merge; any synchronous operation expected to exceed its API Performance Standards category (`04_API_STANDARDS.md` Section 28) is implemented as a Background Job (`02_SYSTEM_ARCHITECTURE.md` Section 4.6) from its first version, not optimized reactively after a production incident.

---

## 27. Security Coding Standards

The security-development discipline (RLS-independent tenant scoping, centralized authZ middleware, never trusting client-supplied identity/role/tenant fields) is fixed in `06_DEVELOPMENT_RULES.md` Section 26 and operationalized in full in `09_SECURITY_GUIDE.md`. At the code level: every new data-access function is written and reviewed as if Row Level Security (`03_DATABASE_ARCHITECTURE.md` Section 5.2) did not exist — application-layer tenant scoping is never omitted on the assumption that RLS alone is sufficient, consistent with the independently-sufficient-layers principle in `09_SECURITY_GUIDE.md` Section 5. Injection-prevention (parameterized queries only, per `09_SECURITY_GUIDE.md` Section 13) and output-encoding (Section 14 of `09`) are non-negotiable at every call site, checked by static analysis (Section 33) in addition to Code Review (Section 24).

---

## 28. Reusability Standards

The reusability principles (check for existing logic before writing new logic; extract to shared location on genuine second use) are fixed in `06_DEVELOPMENT_RULES.md` Section 18 and `05_UI_UX_DESIGN_SYSTEM.md` Section 43. At the code level: shared utilities and components live in designated shared packages/folders (`06_DEVELOPMENT_RULES.md` Section 3) with clear, documented (Section 25) public interfaces, discoverable through a consistent naming convention (Section 7) so a search for existing functionality reliably surfaces it before a duplicate is written.

---

## 29. AI-Assisted Coding Standards

The AI-assisted development principles (identical standards as human engineers, mandatory locked-handbook consultation, elevated review attention on tenant isolation/authZ/validation) are fixed in `06_DEVELOPMENT_RULES.md` Section 38. At the code level: AI-generated code is held to every standard in this document with no exception — naming (Section 7), typing (Section 17), layering (Sections 13–16), and security coding standards (Section 27) apply identically regardless of whether a human or an AI coding assistant authored the change. AI-generated code additionally receives explicit reviewer attention on the specific defect classes AI assistants are most likely to introduce plausibly-but-incorrectly: omitted tenant-scoping on a new query, over-broad `any` typing (Section 17) to make code "just work," and copied-but-uncustomized validation logic (Section 20) that doesn't actually match the entity it's applied to.

---

## 30. Refactoring Standards

The refactoring principles (behavior-preserving, pre-covered by tests, incremental) are fixed in `06_DEVELOPMENT_RULES.md` Section 36. At the code level: a refactor is verified behavior-preserving by running the full existing test suite for the affected code (`10_TESTING_GUIDE.md` Section 9) before and after the change with identical results — a refactor that requires changing existing test assertions to pass is, by definition, not a pure refactor and is re-classified as a feature/behavior change subject to `06_DEVELOPMENT_RULES.md` Section 34's approval workflow.

---

## 31. Technical Debt Management

The technical-debt tracking principles (documented, distinct from defects, logged in `14_DECISION_LOG.md`) are fixed in `06_DEVELOPMENT_RULES.md` Section 37. At the code level: every accepted piece of technical debt is marked in code with a consistent, searchable marker referencing its `14_DECISION_LOG.md` entry — an undocumented, unmarked shortcut in code is treated as a defect (Section 18/24), not as accepted debt, since accepted debt is definitionally tracked.

---

## 32. Code Quality Metrics

The following metrics are tracked continuously as objective, mechanically-computed signals feeding Code Review (Section 24) and Static Analysis (Section 33):

- **Cyclomatic Complexity:** a per-function/method ceiling (exceeding it triggers the KISS-violation review in Section 5) — the exact numeric ceiling is a tooling-configuration parameter recorded in `14_DECISION_LOG.md`, set conservatively enough to catch genuinely hard-to-test logic.
- **Duplication percentage:** tracked platform-wide as the DRY-enforcement signal (Section 4).
- **File/module size:** an upper bound on lines-per-file, used as a Single-Responsibility proxy signal (Section 3) — a file substantially exceeding the bound is reviewed for whether it has taken on multiple responsibilities.
- **Test coverage:** the layer-specific floors already fixed in `10_TESTING_GUIDE.md` Section 32 (80% Service layer, 75% Repository layer, 70% UI components, 100% mandatory API categories) — this document does not redefine those numbers, it treats them as binding code-quality metrics enforced identically to the metrics above.
- Metrics are a **floor, not a target**, consistent with the substance-over-metric principle already fixed in `10_TESTING_GUIDE.md` Section 32 — meeting every metric does not excuse code that otherwise violates a standard in this document.

---

## 33. Static Analysis Standards

- Static analysis runs on every change as part of CI (`08_DEPLOYMENT_GUIDE.md` Section 5), checking: type-safety violations (Section 17), the Code Quality Metrics thresholds (Section 32), security-relevant patterns (raw SQL construction per `09_SECURITY_GUIDE.md` Section 13, unsafe output rendering per `09_SECURITY_GUIDE.md` Section 14), and circular dependencies (Section 11).
- A static analysis failure blocks promotion through the Environment Promotion Path (`08_DEPLOYMENT_GUIDE.md` Section 4), identically to a failing automated test (`10_TESTING_GUIDE.md` Section 31) — static analysis findings are not a lower-priority category of feedback.
- Static analysis rule configuration is version-controlled alongside the codebase it analyzes, reviewed with the same rigor as any other change (Section 24) when modified — a rule is never silently loosened to make a failing build pass without that change itself being reviewed and justified.

---

## 34. Linting & Formatting Standards

- Code formatting is fully automated and non-negotiable — a single, shared formatter configuration is applied platform-wide, and no code is merged with formatting that deviates from the automated formatter's output, eliminating formatting as a subject of manual Code Review discussion entirely.
- Linting enforces the mechanically-checkable subset of this document's standards (naming conventions per Section 7 where tooling-expressible, unused-code detection per Section 6's YAGNI principle, import-boundary enforcement per Section 11) as build-blocking errors, not advisory warnings, for any rule tied to a binding standard in this document.
- Formatter and linter configuration is applied identically across every application and package in the monorepo (`06_DEVELOPMENT_RULES.md` Section 3) — no module carries a divergent formatting or linting configuration from the rest of the codebase.

---

## 35. Explicit Non-Goals of This Document

- This document does not contain source code, SQL, API implementations, or code examples of any kind.
- This document does not restate the architectural and workflow principles already fixed in `06_DEVELOPMENT_RULES.md` — it operationalizes them at the code-mechanics level only, per the Scope Note.
- This document does not select a specific programming language, framework, linter, or formatter product — Section 17's TypeScript assumption is explicitly flagged as pending formal `14_DECISION_LOG.md` confirmation, and specific tool selection for linting/formatting/static analysis (Sections 33–34) is likewise a `14_DECISION_LOG.md`-recorded implementation decision.
- This document does not set numeric CI pipeline timing or infrastructure configuration — that is owned by `08_DEPLOYMENT_GUIDE.md`.
- This document does not define Git branching or commit mechanics — that is owned by `12_GIT_WORKFLOW.md`.

---

**End of 11_CODING_STANDARDS.md**
