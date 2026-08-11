# School OS — Release Information

## Release Version

**MVP v1.0**

## Release Date

2026-08-11

## Git Commit (Release Point)

```
904f1af [Phase7] Harden School OS and Prepare Beta Release
```

(Phase 8 is verification and documentation only — no application code changed. Phase 8 documentation commits follow this commit in history, but the release point for actual application code is `904f1af`.)

## Rollback Point

`904f1af` — the last commit before this release tag. If a rollback is ever needed, this is the last known-good state prior to the Phase 8 release designation. See `MVP_PRODUCTION_HANDOVER.md` Section 12 for the full rollback procedure.

## Included Modules (Phases 1–6)

| Phase | Module                                                                                                     | Commit                                        |
| ----- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| 1–2   | Foundation, Auth, RBAC, School/Branch/Session/Class/Section/Subject/Teacher/Student/Parent/User Management | (Phase 1–2 commits, prior to this transcript) |
| 3     | Attendance, Assessment & Grading (Exam/Results), Homework/Submissions                                      | `ac4f3ec`, `c804979`                          |
| 4     | Communication (Announcements, Notification Events/Delivery)                                                | `f84c46d`                                     |
| 5     | Fee & Finance (Fee Structures, Assignments, Invoices, Payments)                                            | `94506ed`                                     |
| 6     | Reporting & Analytics (Dashboard, 5 reports)                                                               | `bd853d2`                                     |
| 7     | Hardening (security fix, performance fix, full regression)                                                 | `8ec01c7`, `904f1af`                          |

## Deployment Prerequisites

See `MVP_PRODUCTION_HANDOVER.md` Section 8 and `MVP_DEPLOYMENT_GUIDE.md` Sections 3–8 for the full checklist. Summary:

1. Supabase production project (Auth + Postgres + Storage)
2. All required environment variables set in Vercel
3. Storage bucket created
4. Database migrated + seeded (Section 9 of the handover doc)
5. First Super Admin bootstrapped (one manual SQL insert)
6. Supabase Auth redirect URLs configured for the production domain
7. Supabase PITR (Point-in-Time Recovery) enabled

## Known Issues

See `MVP_DEPLOYMENT_GUIDE.md` Section 11 (full list) and `MVP_PRODUCTION_HANDOVER.md` Section 13 (handover-relevant highlights). No unresolved Critical or High issues.

## Production Readiness Verdict

**READY WITH CONDITIONS** — see the Phase 8 final report for the full classification and reasoning.
