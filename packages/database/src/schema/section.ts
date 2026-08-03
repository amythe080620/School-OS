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
import { schoolClass } from "./class";

/**
 * Section (Cluster D, 03_DATABASE_ARCHITECTURE.md Section 3.5:
 * "Class --1--*--> Section"). schoolId/branchId/academicSessionId are all
 * denormalized from the parent Class (Task 2.4's schoolClass already has
 * all three) - same rationale as Class itself denormalizing schoolId:
 * avoids joins on tenant-scoped queries/RLS checks, and lets "Branch
 * Mapping"/"Academic Session Mapping" be queried directly per Task 2.5's
 * explicit field list, not only derived through Class.
 */
export const sectionStatusEnum = pgEnum("section_status", ["active", "inactive"]);

export const section = pgTable(
  "section",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => school.id, { onDelete: "restrict" }),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branch.id, { onDelete: "restrict" }),
    academicSessionId: uuid("academic_session_id")
      .notNull()
      .references(() => academicSession.id, { onDelete: "restrict" }),
    classId: uuid("class_id")
      .notNull()
      .references(() => schoolClass.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    code: text("code").notNull(),
    displayOrder: integer("display_order").notNull().default(0),
    capacity: integer("capacity"),
    status: sectionStatusEnum("status").notNull().default("active"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
    isDeleted: boolean("is_deleted").notNull().default(false),
  },
  (table) => [
    index("section_school_id_idx").on(table.schoolId),
    index("section_branch_id_idx").on(table.branchId),
    index("section_academic_session_id_idx").on(table.academicSessionId),
    index("section_class_id_idx").on(table.classId),
    // "Section Code must be unique within a Class for an Academic Session" (Task 2.5).
    unique("section_class_session_code_unique").on(
      table.classId,
      table.academicSessionId,
      table.code,
    ),
  ],
).enableRLS();
