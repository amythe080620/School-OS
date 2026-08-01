# 03_DATABASE_ARCHITECTURE.md
## School OS — Database Architecture

**Document Status:** 🔒 LOCKED — Approved & Ratified as Permanent Project Constitution (Phase 0) — Revision 3 (Post Enterprise Database Readiness Review). No further modification without explicit owner-approved revision request.
**Version:** 1.0
**Status:** LOCKED
**Architecture State:** APPROVED
**Document Owner:** Chief Enterprise Software Architect
**Authority:** This document implements `01_MASTER_HANDBOOK.md` (LOCKED) and `02_SYSTEM_ARCHITECTURE.md` (LOCKED). Where any apparent conflict exists, those documents take precedence and this document must be corrected to match them.
**Scope Note:** This document defines database **philosophy, standards, entity relationships, ownership, security, performance, integrity, backup, and growth strategy only**. It contains **no SQL, no CREATE TABLE statements, no migrations, and no column definitions**. Physical schema implementation is a future, separate deliverable governed by this document.

---

## 1. Database Philosophy

### 1.1 Multi-Tenant Strategy

School OS uses a **shared-database, shared-schema, tenant-scoped-rows** strategy: one PostgreSQL database and one schema serve every School (tenant) on the platform. No tenant receives a separate database or separate schema. Tenancy is a *data property*, enforced on every tenant-owned entity, not a *deployment property*.

This strategy is chosen because it directly satisfies the Master Handbook's Scalability Philosophy and Success Criteria (grow from one school to many without architectural rework) and the System Architecture's single-database principle (`02_SYSTEM_ARCHITECTURE.md` Section 5) — a shared schema can scale to a large number of tenants through indexing, pooling, and (if ever required) partitioning, without the operational burden of provisioning and migrating a new schema per customer.

### 1.2 Single Database Architecture

- One physical PostgreSQL database instance (with standard high-availability replication as defined operationally in `08_DEPLOYMENT_GUIDE.md`) is the system of record for the entire platform.
- All business domains listed in Section 3 live in this one database.
- The single-database model is deliberately chosen over "database-per-tenant" because database-per-tenant does not scale operationally toward the 1,000–10,000-school horizon defined in Section 9, and contradicts the centralized-governance principle in `01_MASTER_HANDBOOK.md` Section 8.

### 1.3 Tenant Isolation Philosophy

- **The School is the tenant boundary** (per Master Handbook Glossary). Every table that stores School-owned or Branch-owned data carries an explicit, mandatory tenant-identifying reference back to its owning School.
- Isolation is enforced in layers, consistent with `02_SYSTEM_ARCHITECTURE.md` Section 5:
  1. **Application layer** — every query is constructed within a resolved tenant context; there is no code path that queries tenant-owned data without a tenant scope.
  2. **Database layer** — Row Level Security (philosophy defined in Section 5.2) acts as a mandatory, non-bypassable last line of defense, so that even a defective or compromised application-layer query cannot return another tenant's rows.
- **Branch is a secondary, intra-tenant scope**, never an isolation boundary in its own right — a Branch's data is always reachable within its own School's isolation boundary; Branch scoping narrows visibility within a tenant, it does not create a new tenant boundary (per Master Handbook Section 8).

### 1.4 School vs Branch Ownership Model

- Every School-owned entity belongs to exactly one School for its entire lifecycle; a record is never transferred between Schools.
- Every Branch-owned entity belongs to exactly one Branch, which belongs to exactly one School; Branch-owned data is a strict subset of its parent School's data.
- Some entities are **School-level but not Branch-specific** (e.g., school-wide configuration, school-wide staff roles) and are visible across all of that School's Branches to appropriately-scoped roles (School Owner, School Administrator), per `01_MASTER_HANDBOOK.md` Section 8.
- Some entities are **Branch-specific** (e.g., a Branch's class roster, a Branch's local attendance records) and are scoped to that Branch by default for Branch-level roles, while remaining visible to School-level roles within the same School.
- This two-level ownership model (School → Branch) is fixed; no third ownership level (e.g., "sub-branch") exists in the foundational architecture.

### 1.5 Data Lifecycle Philosophy

- **Creation:** every record is created within an explicit tenant (and, where applicable, branch) context; creation without a resolvable tenant context is architecturally impossible (Section 1.3).
- **Active use:** records are read/written through the API layer only, per `02_SYSTEM_ARCHITECTURE.md`.
- **Modification:** changes to significant business records are tracked via audit fields (Section 2.7) so that history is never silently lost.
- **Retirement:** records that are no longer active (e.g., a student who has left, a staff member who has exited) are not physically deleted by default — they move to a soft-deleted / inactive state (Section 2.6), preserving historical integrity for reporting, audit, and legal record-keeping.
- **Purging:** permanent physical deletion is a rare, deliberate, tenant-authorized or platform-governed operation (e.g., regulatory data-deletion request), never a routine consequence of normal application use.
- **Archiving:** data that is no longer operationally active but must be retained is moved toward the archiving strategy defined in Section 6.5, rather than accumulating indefinitely in hot operational tables.

---

## 2. Database Standards

### 2.1 Naming Conventions

- All table and column names use `snake_case`, English, singular-noun-based table names describing one row's entity (e.g., a table storing students is conceptually "student," not "students" or "studentList") — exact casing/pluralization conventions are ratified at schema-definition time but must be applied **uniformly across every table with no exceptions**.
- Names are descriptive and unambiguous; abbreviations are avoided except for universally-understood terms (e.g., "id").
- Every tenant-owning reference field follows a single, consistent naming pattern across all tables (finalized at schema-definition time), so that tenant-scoping code can be written generically rather than table-by-table.

### 2.2 Primary Key Standards

- Every table has exactly one primary key.
- Primary keys are surrogate (system-generated), never a business/natural value (e.g., never a national ID, admission number, or email), so that business data can change without breaking referential structure.

### 2.3 Foreign Key Standards

- Every relationship between entities is enforced with a formal foreign key constraint — relationships are never implied or enforced only in application code.
- Every School-owned or Branch-owned table's tenant-reference field is itself a foreign key back to the owning School (and Branch, where applicable), making tenant ownership a structurally enforced fact, not a convention.

### 2.4 UUID Strategy

- All primary keys across the platform use UUIDs rather than sequential integers.
- Rationale: UUIDs prevent record-count/growth-rate leakage across tenants, avoid cross-environment ID collisions (Development/Staging/Production per `02_SYSTEM_ARCHITECTURE.md` Section 15), and remove any incentive to guess adjacent tenant IDs — directly reinforcing the Tenant Isolation Philosophy (Section 1.3).

### 2.5 Timestamp Standards

- Every table includes standardized creation and last-modified timestamps, stored in UTC, with time zone awareness — no naive/local timestamps are used anywhere in the schema.
- Domain-specific dates/times (e.g., an academic session's start date, an attendance record's date) are additionally modeled explicitly within their own domain, separate from the generic audit timestamps.

### 2.6 Soft Delete Strategy

- Business-significant entities (students, staff, financial records, academic records) are never physically deleted through normal application flows; they are marked inactive/retired via a standardized soft-delete indicator, consistent with Section 1.5.
- Purely transient or non-business-critical data (e.g., certain cache-adjacent or system-generated log rows) may be exempt from soft-delete and use direct deletion or retention-window expiry instead — exemptions are explicit and documented per-domain in Section 3, not assumed.
- Every query pattern in the application layer must default to excluding soft-deleted rows, with an explicit, audited override required to view them.

### 2.7 Audit Field Standards

- Every business-significant table records: who created the record, when it was created, who last modified it, and when — at minimum.
- For entities with regulatory, financial, or academic-record significance, a fuller change-history approach (see Versioning Strategy, 2.8) applies rather than only "last modified" overwriting prior state.
- Audit fields are populated by the application layer using the authenticated user's identity resolved during the Authentication/Authorization Flow (`02_SYSTEM_ARCHITECTURE.md` Sections 7–8) — never a client-supplied value.

### 2.8 Versioning Strategy

- Two distinct forms of "versioning" exist in this architecture and must not be conflated:
  1. **Row-level history** — for business-critical, change-sensitive domains (e.g., Fees, Payments, Exams, Attendance corrections), prior states are preserved (via an audit/history trail) rather than overwritten silently, so a record's evolution is always reconstructable.
  2. **Schema versioning** — the database schema itself evolves through an ordered, tracked migration history (mechanics owned by a future implementation document), ensuring Development, Staging, and Production always run a known, identical schema version per `02_SYSTEM_ARCHITECTURE.md` Section 15.
- Business documents that are inherently revisable (e.g., a report card before/after correction) follow the row-level history principle rather than being edited in place with no trace.

---

## 3. Complete Entity-Relationship Design (Conceptual)

This section defines every business domain, its conceptual entities, its ownership level, and its relationships to other domains. No columns are defined. Entities are named conceptually; exact table/column definitions are a future schema-definition deliverable strictly bound by this design.

### 3.1 Domain Cluster Map (High-Level)

```
                         ┌───────────────────────────┐
                         │         PLATFORM           │  (Platform-owned)
                         │  Super Admin · Settings     │
                         │  (global reference data)    │
                         └────────────┬────────────────┘
                                      │ onboards / governs
                                      ▼
                         ┌───────────────────────────┐
                         │          SCHOOL             │  (Tenant boundary)
                         └────────────┬────────────────┘
                                      │ has many
                                      ▼
                         ┌───────────────────────────┐
                         │          BRANCH             │  (Intra-tenant scope)
                         └────────────┬────────────────┘
                                      │
        ┌─────────────────┬──────────┼───────────────┬──────────────────┐
        ▼                 ▼          ▼                ▼                  ▼
   IDENTITY &         PEOPLE     ACADEMIC          FINANCE          REPORTING &
   ACCESS             (Students, STRUCTURE &       (Fees,           ANALYTICS
   (Users, Roles,     Parents,   OPERATIONS         Payments)        (reads across
   Permissions)       Teachers)  (Sessions, Classes,                  all clusters)
                                 Sections, Subjects,
                                 Admissions, Attendance,
                                 Exams, Homework)
        │                 │          │                │                  │
        └────────┬────────┴────┬─────┴───────┬────────┴─────────┬────────┘
                  ▼             ▼             ▼                  ▼
           COMMUNICATION   CONTENT       INTELLIGENCE      PLATFORM INTEGRITY
           (Notifications) (Website CMS)   (AI — Reserved)  (Audit Logs, Files)

                         ┌───────────────────────────┐
                         │  EXTENDED SERVICES          │  (Reserved / Future
                         │  Library · Transport         │   Expansion — not
                         │                              │   part of Phase 0)
                         └───────────────────────────┘
```

Every branch below "SCHOOL" ultimately traces back to a School (tenant); nothing in the People, Academic, Finance, Extended Services, Communication, or Content clusters exists without an owning School.

---

### 3.2 Cluster A — Platform & Tenancy

**Entities:** Platform (conceptual singleton), Super Admin Account, School (Organization), Branch, Platform Settings, School Settings.

```
Platform (singleton)
   │ 1───* 
   ▼
School ───1───* ──▶ Branch
   │
   └──1───1──▶ School Settings
                (School-owned configuration)
Branch ──1───1──▶ (inherits School Settings; may hold Branch-level overrides
                    only where explicitly permitted by School configuration)
```

- **Ownership:** Platform Settings = Platform-owned. School, Branch, School Settings = School-owned (Branch is intra-tenant, see 1.4).
- **Relationships:** One Platform governs many Schools. One School has many Branches. One School has exactly one School Settings record; Branch-level configuration overrides (where permitted) reference both the Branch and its parent School.

### 3.3 Cluster B — Identity & Access

**Entities:** User Account, Role, Permission, Role-Permission Assignment, User-Role Assignment, User-Tenant Association.

```
User Account ──*───1──▶ School   (a user belongs to exactly one School, except Super Admin)
     │                              
     ├──*───*──▶ Role  (via User-Role Assignment)
     │
Role ──*───*──▶ Permission (via Role-Permission Assignment)
```

- **Ownership:** Role and Permission *definitions* are Platform-owned (fixed set per `01_MASTER_HANDBOOK.md` Section 12 Glossary distinction). User Accounts and their Role Assignments are School-owned. Super Admin accounts are Platform-owned and stand outside the School ownership model entirely.
- **Relationships:** A User belongs to one School (Branch-level assignment where relevant, e.g., Branch Head, Teacher). A User holds one or more Roles. A Role is bound to a fixed set of Permissions (platform-defined), with School-level configurability limited to what `01_MASTER_HANDBOOK.md` Section 12 permits.
- **Permission inheritance** is detailed in Section 5.3.

### 3.4 Cluster C — People

**Entities:** Student, Parent/Guardian, Student-Guardian Relationship, Teacher, Staff (non-teaching).

```
School/Branch ──1───*──▶ Student
Student ──*───*──▶ Parent/Guardian   (via Student-Guardian Relationship)
School/Branch ──1───*──▶ Teacher
School/Branch ──1───*──▶ Staff (non-teaching)
Teacher / Staff ──1───1──▶ User Account
Parent/Guardian ──1───1──▶ User Account
Student ──0/1───1──▶ User Account (student portal access, where applicable)
```

- **Ownership:** All entities in this cluster are School-owned (Branch-scoped by default for Student, Teacher, Staff).
- **Relationships:** A Student may have multiple Parents/Guardians, and a Parent/Guardian may be linked to multiple Students (siblings), even across Branches of the same School, but never across different Schools. Every Teacher, Staff member, and Parent has exactly one underlying User Account; Students may or may not have direct portal accounts depending on age/policy, without breaking the data model.

### 3.5 Cluster D — Academic Structure & Operations

**Entities:** Academic Session (year/term), Class (Grade/Standard), Section, Subject, Admission (application/enrollment record), Attendance Record, Exam, Exam Result, Homework/Assignment.

```
School ──1───*──▶ Academic Session
Academic Session ──1───*──▶ Class
Class ──1───*──▶ Section
Class ──*───*──▶ Subject (via Class-Subject association)
Section ──1───*──▶ Student Enrollment (Student within a Section for a Session)
Admission ──1───1──▶ Student  (an approved Admission produces/links to a Student record)
Section + Subject + Teacher ──1───*──▶ Attendance Record (per session date)
Section + Subject ──1───*──▶ Exam ──1───*──▶ Exam Result (per Student)
Section + Subject ──1───*──▶ Homework/Assignment ──1───*──▶ Homework Submission (per Student)
```

- **Ownership:** All entities in this cluster are School-owned, Branch-scoped by default (a Class/Section belongs to one Branch of one School), except Subject definitions, which may exist as School-level shared reference data reused across Branches (see Section 4).
- **Relationships:** An Academic Session bounds a school year/term. Classes and Sections exist within a Session. Attendance, Exams, and Homework are always anchored to a specific Section, Subject, and Academic Session — never floating without academic context. Admissions is the intake process that, upon approval, produces the Student record and its initial Enrollment.
- **Branch transfer:** a Student may be re-enrolled into a different Section or Branch of the *same* School across or within Academic Sessions (e.g., an internal branch transfer); this is modeled as a new Enrollment record referencing the same Student, preserving prior Enrollment history rather than overwriting it — consistent with the row-level history principle (Section 2.8). A Student is never transferred to a *different* School under this model; that scenario is treated as the Student leaving one School (retirement, Section 1.5) and undergoing a new Admission at another School, since the School is the tenant boundary and no entity may cross it.

### 3.6 Cluster E — Finance

**Entities:** Fee Structure, Fee Assignment (Student-level), Invoice, Payment, Payment Method Record.

```
School/Branch ──1───*──▶ Fee Structure (defines fee categories/amounts per Class/Session)
Fee Structure ──1───*──▶ Fee Assignment ──*───1──▶ Student
Fee Assignment ──1───*──▶ Invoice ──1───*──▶ Payment ──*───1──▶ Payment Method Record
```

- **Ownership:** School-owned (Branch-scoped where fee structures differ by Branch).
- **Relationships:** A Fee Structure generates Fee Assignments per Student (typically per Class/Session). Each Fee Assignment can produce one or more Invoices over time (e.g., installments), and each Invoice can receive one or more Payments (e.g., partial payments) — consistent with the row-level history principle in Section 2.8, since financial records must never be silently overwritten. Each Payment references the Payment Method Record used (e.g., which channel/instrument it was captured through), preserving a complete, non-destructive payment trail per Student.

### 3.7 Cluster F — Extended Services (Reserved / Future Expansion)

**Entities:** Library (Book Catalog, Book Copy, Book Issue/Return record), Transport (Route, Vehicle, Stop, Student-Route Assignment).

```
School/Branch ──1───*──▶ Book Catalog Entry ──1───*──▶ Book Copy
Book Copy ──1───*──▶ Book Issue Record ──*───1──▶ Student/Staff (borrower)

School/Branch ──1───*──▶ Transport Route ──1───*──▶ Stop
Transport Route ──1───*──▶ Vehicle Assignment
Student ──*───1──▶ Transport Route (via Student-Route Assignment)
```

- **Scope status:** `01_MASTER_HANDBOOK.md` Section 19 explicitly names transport management and library management as **future expansion modules**, not among the eleven core Business Modules defined in Section 14. Consistent with that, this cluster — like Cluster I (AI) — is modeled now for extensibility only. It is **not part of the Phase 0 core schema** and is not built out until a future handbook amendment formally activates it per Section 19's approval process.
- **Ownership (upon future activation):** School-owned, Branch-scoped by default (a Branch would manage its own library and transport operations).
- **Relationships (upon future activation):** Library issue/return records would always reference both a specific Book Copy and a specific borrower (Student or Staff), preserving full lending history. Transport assignments would link a Student to a Route, composed of Stops and served by assigned Vehicles.
- **Why modeled now:** including the conceptual shape here — without activating it — lets a future activation slot cleanly into the existing School/Branch ownership model (Section 1.4) without requiring a redesign, directly supporting the Future Growth Strategy (Section 9) and `01_MASTER_HANDBOOK.md` Section 19.

### 3.8 Cluster G — Communication

**Entities:** Notification Template, Notification Event, Notification Delivery Record, Announcement.

```
Business Module (Attendance, Fees, Exams, etc.) ──*───1──▶ Notification Event
Notification Event ──1───*──▶ Notification Delivery Record (per recipient/channel)
School/Branch ──1───*──▶ Announcement ──*───*──▶ Recipient Audience (Role/Section scope)
```

- **Ownership:** School-owned (Announcements, Notification Events triggered by School activity). Notification Templates may be Platform-owned shared defaults, with School-level overrides permitted (see Section 4).
- **Relationships:** Any business module can raise a Notification Event; each Event fans out into one or more Delivery Records per recipient/channel, consistent with the decoupled Notification Architecture in `02_SYSTEM_ARCHITECTURE.md` Section 11.

### 3.9 Cluster H — Website CMS

**Entities:** Public Page, Page Section/Block, Media Reference, Inquiry/Lead (from Public Website).

```
School ──1───*──▶ Public Page ──1───*──▶ Page Section/Block
Public Website (unauthenticated) ──*───1──▶ Inquiry/Lead ──0/1───1──▶ Onboarding Request
```

- **Scope status:** Website CMS is not separately named among the eleven core Business Modules in `01_MASTER_HANDBOOK.md` Section 14, but it is in scope as the content-storage domain required to operate the **Public Website** client surface, which is explicitly defined in the locked `02_SYSTEM_ARCHITECTURE.md` Section 4.1. It is treated as supporting infrastructure for an already-scoped client, not as a twelfth independent business module — unlike Cluster F, it requires no future amendment to be part of Phase 0.
- **Ownership:** School-owned once a School exists; an Inquiry/Lead submitted before a School exists is Platform-owned until it is approved and converted into a School via the Platform Administration Module (per `02_SYSTEM_ARCHITECTURE.md` Section 4.1).
- **Relationships:** Public Pages belong to a School (for School-specific public presence, if applicable) or to the Platform (for the platform's own public marketing site) — these are two distinct CMS ownership contexts and must not be merged.

### 3.10 Cluster I — AI (Reserved)

**Entities:** AI Interaction Log, AI-Generated Content Reference (conceptual placeholders only).

```
User Account + Tenant Context ──1───*──▶ AI Interaction Log
AI Interaction Log ──0/1───1──▶ AI-Generated Content Reference (e.g., linked to a Notification
                                  draft, Report insight — always tied back to the originating
                                  business entity)
```

- **Ownership:** School-owned (an AI interaction always occurs within a resolved tenant context, per `02_SYSTEM_ARCHITECTURE.md` Section 19 — no AI-specific bypass of tenant isolation).
- **Relationships:** This cluster is reserved for the future integration points defined in `02_SYSTEM_ARCHITECTURE.md` Section 19 and is not activated in the foundational schema; it is modeled now only so future activation does not require a structural redesign.

### 3.11 Cluster J — Platform Integrity

**Entities:** Audit Log Entry, File/Media Object Reference.

```
Any Business Entity (School-owned) ──1───*──▶ Audit Log Entry (change history)
Any Business Entity (School-owned) ──0/1───*──▶ File/Media Object Reference
```

- **Ownership:** Audit Log Entries and File/Media References are School-owned (tenant-scoped), attached to the entity and tenant they originated from. Platform-level audit logs (e.g., Super Admin actions) are Platform-owned, kept structurally distinct from School-owned audit trails.
- **Relationships:** Any business-significant table may generate Audit Log Entries reflecting the change-tracking principle in Section 2.7/2.8. File/Media References are the database-side pointers consumed by the File/Media Service (`02_SYSTEM_ARCHITECTURE.md` Section 10) — the database never stores raw file bytes, only tenant-scoped references to them.

### 3.12 Cluster K — Reporting & Analytics

**Entities:** Saved Report Definition, Dashboard Configuration.

```
User Account (School-level role) ──1───*──▶ Saved Report Definition
User Account (School-level role) ──1───*──▶ Dashboard Configuration
Saved Report Definition / Dashboard Configuration ──*───▶ (reads across existing
       tenant-scoped clusters: People, Academic, Finance, Communication, etc.)
```

- **Ownership:** School-owned (a saved report or dashboard configuration belongs to the School/User that created it).
- **Relationships:** The Reporting & Analytics Module (`01_MASTER_HANDBOOK.md` Section 14) is primarily a **read/query layer** across the other clusters in this section — it does not duplicate or own the underlying business data it reports on (Students, Attendance, Fees, etc.). Its only owned entities are the user-configurable artifacts (Saved Report Definitions, Dashboard Configurations) that describe *what* to query and *how* to present it. All underlying queries executed by this module remain subject to the same tenant isolation, RLS, and permission-inheritance rules as any other read (Section 5) — a report can never surface data outside the requesting user's authorized tenant/branch scope.

---

## 4. Data Ownership Model

| Ownership Category | Definition | Examples from Section 3 |
|---|---|---|
| **Platform-owned** | Exists outside any single School's boundary; governed solely by Super Admin | Platform Settings, Role/Permission *definitions*, Super Admin accounts, pre-conversion Inquiry/Lead records, Platform-level Audit Logs, Platform public marketing pages |
| **School-owned** | Belongs to exactly one School; visible across that School's Branches to School-level roles | School Settings, Academic Sessions, Fee Structures, School-wide Staff roles, School-level Announcements, School's own CMS pages, Saved Report Definitions |
| **Branch-owned** | Belongs to exactly one Branch within one School; default visibility limited to that Branch for Branch-level roles | Class/Section rosters, Branch-local Attendance |
| **Shared reference data** | Platform-defined defaults that Schools may consume as-is or override within their own tenant scope; never a channel for cross-tenant data leakage | Notification Template defaults, standard Subject reference lists — once overridden by a School, the override is School-owned and takes precedence for that School only |

This table is the binding classification for every entity defined in Section 3; any entity not explicitly classified elsewhere defaults to **School-owned** unless a future handbook amendment states otherwise.

---

## 5. Security

### 5.1 Tenant Isolation Strategy

- Every School-owned and Branch-owned table carries a mandatory, non-nullable reference to its owning School (and Branch, where applicable) — there is no optional or "global" row within a tenant-owned table.
- Isolation is verified at three layers (restated from Section 1.3): resolved tenant context (application), tenant-scoped query construction (application), and Row Level Security (database) — the third layer must independently hold even if the first two contain a defect.

### 5.2 Row Level Security Philosophy

- Row Level Security (RLS) is the database-level enforcement mechanism for tenant isolation, applied to every School-owned and Branch-owned table.
- Philosophy: the database connection/session used by the application layer carries the resolved tenant (and role) context, and RLS policies restrict every read and write to rows matching that context — this makes tenant isolation a property of the database itself, not solely of application code correctness.
- Platform-owned tables (Section 4) are exempt from tenant-scoped RLS but remain protected by role-based policies restricting them to Super Admin context only.
- Exact RLS policy definitions are a schema-implementation detail; this document fixes the requirement that RLS **must** exist on every tenant-owned table, with no table exempted without an explicit, documented, approved exception.

### 5.3 Permission Inheritance

- Permissions attach to Roles (Section 3.3); Users inherit Permissions through their assigned Role(s), never through direct, ad hoc per-user permission grants — this keeps authorization auditable and consistent with `02_SYSTEM_ARCHITECTURE.md` Section 8.
- School-level roles (Owner, Administrator) inherit visibility across all Branches of their own School; Branch-level roles are scoped to their own Branch by default (Section 1.4).
- Permission inheritance never crosses the School (tenant) boundary under any role, including Super Admin's default operating mode — Super Admin's cross-tenant visibility is an explicit, separate, audited capability (Section 5.4), not an inherited Permission within the normal Role hierarchy.

### 5.4 Data Visibility Rules

- A User can only see data within their own School; a Branch-scoped User can only see data within their own Branch by default, per Section 1.4.
- Cross-branch visibility within the same School is granted only to School-level roles, never automatically to Branch-level roles.
- Cross-tenant visibility is granted only to the Super Admin layer, only through the explicit, audited access path defined in `01_MASTER_HANDBOOK.md` Section 9 and `02_SYSTEM_ARCHITECTURE.md` Section 5 — never as a default query result.
- Shared reference data (Section 4) is visible platform-wide by design (it contains no tenant-specific business data), but any School-level override of that reference data is visible only within the overriding School.

---

## 6. Performance

### 6.1 Index Strategy

- Every foreign key, including every tenant-owning reference, is indexed by default — tenant-scoped queries (the most frequent query shape in the system) must never perform a full-table scan.
- Composite indexes are applied wherever queries are predictably filtered by tenant + a secondary dimension (e.g., School + Academic Session, Branch + Class), reflecting real access patterns from the API layer.
- Index strategy is revisited as real query patterns emerge in Staging/Production monitoring (`02_SYSTEM_ARCHITECTURE.md` Section 14), not fixed permanently at design time.

### 6.2 Partitioning Philosophy

- The foundational architecture does **not** require table partitioning at initial launch scale.
- The schema is designed so that **tenant-based partitioning** (e.g., partitioning very large tables by School) is a viable future evolution *without* an application-layer rewrite, because every partitionable table already carries the tenant-reference column that such partitioning would key on (Section 5.1).
- Partitioning is treated as a Section 9 growth-stage response, not a Phase 0 requirement.

### 6.3 Connection Strategy

- Consistent with `02_SYSTEM_ARCHITECTURE.md` Section 17, database connections from horizontally-scaled backend instances are pooled, not opened per-request, so growing the number of Schools and concurrent users does not linearly grow raw connection count against PostgreSQL.

### 6.4 Query Optimization Philosophy

- Queries are designed around known access patterns (tenant-scoped list views, single-record lookups, report aggregations) rather than generic, unbounded queries.
- Pagination is mandatory for any list-style query (consistent with `04_API_STANDARDS.md`, to be defined) — the database layer is designed assuming no endpoint ever requests an entire table's contents in one call.
- Reporting/aggregation-heavy queries (Reporting & Analytics Module) are architected to run against read-optimized paths (e.g., read replicas, per `02_SYSTEM_ARCHITECTURE.md` Section 17) rather than competing with transactional traffic on the primary write path as tenant count grows.

### 6.5 Archiving Philosophy

- Operationally inactive but legally/historically significant data (e.g., closed Academic Sessions, graduated Students, historical financial records) is migrated out of "hot" operational tables into an archive tier on a defined schedule, keeping active operational tables performant as tenant count and history grow.
- Archived data remains retrievable (e.g., for historical reporting, alumni records, or compliance requests) but is not part of the default query path for day-to-day operations.
- Archiving never applies to soft-deleted-but-recently-active data prematurely; the exact time thresholds are an operational parameter set in `08_DEPLOYMENT_GUIDE.md`, not fixed in this document.

---

## 7. Data Integrity

### 7.1 Constraints

- Every relationship in Section 3 is enforced with a formal foreign key constraint (Section 2.3).
- Required business fields (e.g., a Student must belong to a School) are enforced as non-nullable at the database level, not solely validated in application code, so integrity holds even against a defective or bypassed application layer.
- **Uniqueness constraints are tenant-scoped, not global**, wherever the underlying business concept is School-specific (e.g., an admission/roll number is unique *within* a School, not across the entire platform). A global-uniqueness assumption on a tenant-specific value would be a design defect under this architecture and must be treated as such if encountered at schema-definition time.

### 7.2 Cascading Rules

- Deletion of a School-owned parent entity never silently cascades into destructive deletion of dependent business records (e.g., deleting a Class must not silently delete historical Attendance) — the Soft Delete Strategy (Section 2.6) is the default behavior for anything with historical significance.
- Cascading behavior is reserved for genuinely dependent, non-historical data only (e.g., removing a draft, unpublished CMS Page Section along with its unpublished Page) and is explicitly documented per-relationship at schema-definition time — cascade is opt-in per relationship, never a blanket default.

### 7.3 Referential Integrity Philosophy

- No orphaned records are permitted: every Branch references a valid School; every Student, Teacher, Staff, Class, Section, Attendance, Exam, Fee, and Payment record traces back through valid foreign keys to its owning School (and Branch, where applicable).
- Referential integrity is enforced at the database level as the authoritative guarantee, with application-level validation (Section 7.4) as an additional, earlier layer of defense — not a replacement for it.

### 7.4 Validation Philosophy

- Business-rule validation (e.g., a Student cannot be enrolled in two Sections for the same Academic Session, a Payment cannot exceed an Invoice's outstanding balance) is enforced primarily at the application layer (Core API, per `02_SYSTEM_ARCHITECTURE.md` Section 4.5), with database constraints used for the subset of rules that are structural enough to express declaratively (uniqueness, required relationships, valid ranges).
- Validation failures return standardized, predictable errors, per the API-level error-handling approach to be defined in `04_API_STANDARDS.md`.

---

## 8. Backup, Restore & Disaster Recovery Philosophy

- **Backup philosophy:** the single shared database is backed up on a regular, automated schedule sufficient for a commercial multi-tenant SaaS product; because all tenants share one database, every backup is inherently a full-platform backup — there is no "back up one School only" default operation.
- **Restore philosophy:** restoration defaults to platform-wide, point-in-time restoration, preserving referential integrity and tenant isolation exactly as it existed at the restore point. Single-tenant-only restoration (e.g., recovering one School's accidentally-deleted data without affecting others) is a specialized, more complex operational procedure, and its feasibility/approach is governed by `08_DEPLOYMENT_GUIDE.md`, not assumed here as a routine default.
- **Disaster recovery philosophy:** recovery procedures are designed to meet the Recovery Point Objective (RPO) and Recovery Time Objective (RTO) targets set in `08_DEPLOYMENT_GUIDE.md`, and must be periodically tested — a backup that has never been test-restored is not considered a reliable backup under this architecture.
- These philosophies extend, and must remain consistent with, `02_SYSTEM_ARCHITECTURE.md` Section 18.

---

## 9. Future Growth Strategy

This architecture is designed so that the same schema and isolation model serve the platform at every stage below, without redesign:

| Scale | What Changes | What Does NOT Change |
|---|---|---|
| **~10 Schools** | Default configuration: single primary database instance, standard indexing (Section 6.1), no partitioning, no read replicas required | Schema, RLS model, ownership model, entity relationships |
| **~100 Schools** | Introduction of read replicas for reporting/analytics workloads (Section 6.4); connection pooling tuning (Section 6.3); index strategy revisited against real query patterns | Schema, RLS model, ownership model, entity relationships |
| **~1,000 Schools** | Archiving (Section 6.5) becomes operationally necessary rather than optional; vertical scaling of the primary instance; potential introduction of tenant-based table partitioning (Section 6.2) for the largest, highest-volume tables (e.g., Attendance, Notifications) | Tenant boundary definition, ownership model, application-layer query patterns, RLS enforcement principle |
| **~10,000 Schools** | Partitioning (Section 6.2) becomes standard for high-volume domains; possible introduction of dedicated read-scaling infrastructure per `02_SYSTEM_ARCHITECTURE.md` Section 17; archiving and cold-storage tiers become a continuous operational process rather than periodic | The tenant is still the School; the isolation model, ownership model, and entity relationships defined in this document remain unchanged — growth is absorbed through infrastructure and data-layer evolution, never through re-architecting what a "tenant" or "owner" means |

The binding architectural guarantee is: **growth from 10 to 10,000 Schools is addressed entirely through infrastructure, indexing, partitioning, and archiving evolution — never through a change to the tenant boundary, the ownership model, or the entity relationships defined in Section 3.** Any change to those fundamentals requires a formal handbook amendment under `01_MASTER_HANDBOOK.md` Section 19, not an implementation-time decision.

---

## 10. Explicit Non-Goals of This Document

- This document does not define tables, columns, data types, or SQL of any kind.
- This document does not define exact RLS policy syntax, index definitions, or partition keys — only the requirement that they exist and the principles governing them.
- This document does not define API contracts (`04_API_STANDARDS.md`) or UI behavior (`05_UI_UX_DESIGN_SYSTEM.md`).
- This document does not set numeric RPO/RTO targets or backup schedules — those are operational parameters owned by `08_DEPLOYMENT_GUIDE.md`.

---

**End of 03_DATABASE_ARCHITECTURE.md**
