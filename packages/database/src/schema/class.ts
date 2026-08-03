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
 * Class (Cluster D, 03_DATABASE_ARCHITECTURE.md Section 3.5:
 * "Academic Session --1--*--> Class... Branch-scoped by default (a
 * Class/Section belongs to one Branch of one School)"). Task 2.4's dual
 * mapping (Branch + Academic Session) matches this exactly.
 *
 * schoolId is denormalized (derivable via branch.schoolId or
 * academicSession.schoolId, both already FK'd) - same RLS-performance
 * rationale already established for user_role.schoolId (schema/identity.ts):
 * avoids a join on every tenant-scoped query/RLS check.
 */
export const classStatusEnum = pgEnum("class_status", ["active", "inactive"]);

export const schoolClass = pgTable(
  "class",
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
    name: text("name").notNull(),
    code: text("code").notNull(),
    displayOrder: integer("display_order").notNull().default(0),
    capacity: integer("capacity"),
    status: classStatusEnum("status").notNull().default("active"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
    isDeleted: boolean("is_deleted").notNull().default(false),
  },
  (table) => [
    index("class_school_id_idx").on(table.schoolId),
    index("class_branch_id_idx").on(table.branchId),
    index("class_academic_session_id_idx").on(table.academicSessionId),
    // "Class Code must be unique within a Branch for an Academic Session" (Task 2.4).
    unique("class_branch_session_code_unique").on(
      table.branchId,
      table.academicSessionId,
      table.code,
    ),
  ],
).enableRLS();
