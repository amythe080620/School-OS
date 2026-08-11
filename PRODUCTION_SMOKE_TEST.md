# School OS — Production Smoke Test Checklist

**Status:** Every step below was executed against a genuinely fresh database (clean migration + seed, no reused test data) during Phase 8 verification. All steps passed. Use this checklist to re-verify after the actual production deployment.

## 0. Pre-requisite

- [ ] First Super Admin bootstrapped per `MVP_DEPLOYMENT_GUIDE.md` Section 6 (one manual `user_account` insert with `is_super_admin = true`).

## 1. Super Admin

- [ ] Login succeeds
- [ ] Create School
- [ ] Create Branch (under that School)
- [ ] Create Academic Session
- [ ] Create Class
- [ ] Create Section
- [ ] Create Subject
- [ ] Create Teacher
- [ ] Create Student (admission number auto-generated, e.g. `ADM-00001`)
- [ ] Create Parent
- [ ] Create User (via Invite User — real Supabase Auth invite)
- [ ] Assign a Role to that User

## 2. School Admin

- [ ] Login succeeds
- [ ] Can access their own School's data
- [ ] Can manage permitted records (Students, Teachers, Classes, etc. within their School)
- [ ] **Cannot** access another School's data (confirm a 403/404-shaped denial, not a silent empty result that could be mistaken for "no data")

## 3. Branch User (Branch Head)

- [ ] Login succeeds
- [ ] Can access data for their permitted Branch
- [ ] **Cannot** access another Branch's data within the same School

## 4. Academic

- [ ] Mark Attendance for a Section (present/absent/late/excused)
- [ ] Create an Exam and record a result
- [ ] Assign Homework (auto-creates a "pending" submission for every Student in the Section)

## 5. Finance

- [ ] Create a Fee Structure with at least one category/amount line item
- [ ] Assign the Fee Structure to a Student
- [ ] Create an Invoice
- [ ] Record a Payment
- [ ] Confirm the Invoice status updates correctly (`unpaid` → `partially_paid` / `paid`)
- [ ] Confirm a Payment exceeding the outstanding balance is rejected

## 6. Reports

- [ ] Management Dashboard loads with real counts (Students, Teachers, Attendance today, Invoiced/Collected)
- [ ] Student Report loads with per-Student attendance %, exam average, outstanding fees
- [ ] Attendance Report loads with date-range filtering
- [ ] Academic Report loads with exam averages/pass rates and homework completion
- [ ] Fee Report loads with collection totals and by-method breakdown
- [ ] Teacher Report loads with attendance-sessions-marked and homework-assigned counts

## 7. Cross-cutting checks (spot-check while running the above)

- [ ] Every list screen shows loading / empty / error states correctly
- [ ] Pagination works on any list with more than one page of results
- [ ] Search/filter fields on Student, Teacher, and report screens return correct results
- [ ] Notification Center shows real events (e.g. a Student marked absent) and mark-as-read works
- [ ] Posting an Announcement notifies its intended audience role
