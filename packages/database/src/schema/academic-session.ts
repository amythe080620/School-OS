import { pgTable, uuid, text, date, timestamp, boolean, pgEnum, index } from "drizzle-orm/pg-core";
import { school } from "./platform";

/**
 * Cluster D — Academic Structure (03_DATABASE_ARCHITECTURE.md Section 3.5):
 * "School --1--*--> Academic Session... School-owned... visible across
 * that School's Branches to School-level roles" - scoped to School, not
 * Branch, matching Task 2.3's "Only one Academic Session can be ACTIVE
 * for a School" (not per-Branch).
 *
 * Status model (Task 2.3's business rules): inactive (default, upcoming/
 * not yet activated) -> active (the current session; enforced unique per
 * School via a partial unique index, migrate.ts) -> closed (finalized,
 * read-only). isDeleted (archive) is orthogonal, same soft-delete pattern
 * as school/branch - "Archive is only allowed for inactive sessions" is
 * enforced at the Service layer, literally requiring status='inactive'
 * (see academic-session-service.ts's docblock for the literal-reading
 * note).
 */
export const academicSessionStatusEnum = pgEnum("academic_session_status", [
  "inactive",
  "active",
  "closed",
]);

export const academicSession = pgTable(
  "academic_session",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => school.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    code: text("code").notNull(),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    status: academicSessionStatusEnum("status").notNull().default("inactive"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
    isDeleted: boolean("is_deleted").notNull().default(false),
  },
  (table) => [
    index("academic_session_school_id_idx").on(table.schoolId),
    index("academic_session_school_id_code_idx").on(table.schoolId, table.code),
    index("academic_session_status_idx").on(table.status),
  ],
).enableRLS();
