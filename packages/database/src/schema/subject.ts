import {
  pgTable,
  uuid,
  text,
  integer,
  timestamp,
  boolean,
  pgEnum,
  unique,
  index,
} from "drizzle-orm/pg-core";
import { school, branch } from "./platform";
import { academicSession } from "./academic-session";

/**
 * Subject (Cluster D, 03_DATABASE_ARCHITECTURE.md Section 3.5). Unlike
 * Class/Section (Branch-owned, one Branch each), Subject is School-owned
 * directly - Task 2.6's business rule "Every Subject belongs to one
 * School... may be available to multiple Branches" is a genuine
 * many-to-many, the first in Phase 2's business modules so far.
 *
 * subjectAvailability is the junction expressing WHERE and WHEN a Subject
 * is offered: a (Branch, Academic Session) pair. This satisfies both the
 * "multiple Branches" business rule and the separately-listed "Academic
 * Session Mapping" feature in one relationship, rather than two
 * unconnected ones - a School might offer a Subject in Branch A during
 * one Session but not the next, matching Class/Section's own per-Session
 * availability pattern, just expressed as a join table instead of a
 * direct FK since Subject itself has no single owning Branch.
 */
export const subjectTypeEnum = pgEnum("subject_type", ["core", "elective"]);
export const subjectStatusEnum = pgEnum("subject_status", ["active", "inactive"]);

export const subject = pgTable(
  "subject",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => school.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    code: text("code").notNull(),
    type: subjectTypeEnum("type").notNull().default("core"),
    displayOrder: integer("display_order").notNull().default(0),
    status: subjectStatusEnum("status").notNull().default("active"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
    isDeleted: boolean("is_deleted").notNull().default(false),
  },
  (table) => [
    index("subject_school_id_idx").on(table.schoolId),
    // "Subject Code must be unique within a School" (Task 2.6).
    unique("subject_school_code_unique").on(table.schoolId, table.code),
  ],
).enableRLS();

export const subjectAvailability = pgTable(
  "subject_availability",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subject.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branch.id, { onDelete: "cascade" }),
    academicSessionId: uuid("academic_session_id")
      .notNull()
      .references(() => academicSession.id, { onDelete: "cascade" }),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
  },
  (table) => [
    index("subject_availability_subject_id_idx").on(table.subjectId),
    index("subject_availability_branch_id_idx").on(table.branchId),
    unique("subject_availability_unique").on(
      table.subjectId,
      table.branchId,
      table.academicSessionId,
    ),
  ],
).enableRLS();
