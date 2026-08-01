# 12_GIT_WORKFLOW.md
## School OS — Git Workflow (Minimal Phase 1 Stub)

**Version:** 0.1 (Stub — sufficient for Phase 1 start; full handbook deferred)
**Status:** ACTIVE (Interim)

- **Branching model:** trunk-based. `main` is always deployable to Staging (per `08_DEPLOYMENT_GUIDE.md` §4). Every task below is developed on a short-lived branch named `phase1/task-<n>-<short-slug>`, merged to `main` only after passing its Approval Checklist.
- **Commit standard:** implements `06_DEVELOPMENT_RULES.md` §32 — one logical change per commit, message format `[Phase1][Task N] <what changed>`.
- **Merge requirement:** implements `06_DEVELOPMENT_RULES.md` §30 — no self-merge; at least one review pass (which, for solo Phase 1 execution, means an explicit Owner approval checkpoint per task, per the Implementation Workflow you defined).
- **Full Git Workflow handbook remains a future deliverable** if/when needed beyond this minimal stub.

---
**End of 12_GIT_WORKFLOW.md (stub)**
