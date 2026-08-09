import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  pgEnum,
  unique,
  index,
} from "drizzle-orm/pg-core";
import { school } from "./platform";
import { student } from "./student";

/**
 * Parent/Guardian (Cluster E — Admissions, 03_DATABASE_ARCHITECTURE.md
 * Section 3.6): "Parent/Guardian --1--1--> User Account... Student --*--*-->
 * Parent/Guardian (via Student-Guardian Relationship)... A Parent/Guardian
 * may be linked to multiple Students (siblings), even across Branches of
 * the same School, but never across different Schools."
 *
 * School-owned directly (not Branch-owned) - matches "even across
 * Branches of the same School." userId is a NULLABLE slot honoring the
 * locked 1:1 User Account relationship - user_account.id is designed to
 * equal a real Supabase Auth user's id (no .defaultRandom(), Task 1.6),
 * so creating one requires the real Auth signup/invite flow. That flow,
 * and the Parent Portal that would use it, are both explicitly out of
 * this task's scope - so the linkage slot exists (satisfying the data
 * model), but is left unpopulated until a future User Management task
 * builds the real account-creation flow.
 */
export const parentStatusEnum = pgEnum("parent_status", ["active", "inactive"]);

export const parent = pgTable(
  "parent",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => school.id, { onDelete: "restrict" }),
    // Nullable - see docblock. Not a Drizzle .references() call for the
    // same circular-import reason as user_account.avatarFileId; enforced
    // via raw SQL FK in migrate.ts like every other such case.
    userId: uuid("user_id"),

    fullName: text("full_name").notNull(),
    mobileNumber: text("mobile_number"),
    alternateMobileNumber: text("alternate_mobile_number"),
    email: text("email"),
    addressLine1: text("address_line1"),
    addressLine2: text("address_line2"),
    city: text("city"),
    state: text("state"),
    postalCode: text("postal_code"),
    country: text("country"),
    occupation: text("occupation"),
    photoFileId: uuid("photo_file_id"),
    status: parentStatusEnum("status").notNull().default("active"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
    isDeleted: boolean("is_deleted").notNull().default(false),
  },
  (table) => [index("parent_school_id_idx").on(table.schoolId)],
).enableRLS();

/**
 * Student-Guardian Relationship (03_DATABASE_ARCHITECTURE.md's own name
 * for this junction). Relationship and Emergency Contact live HERE, not
 * on parent - the same Parent can be "Mother" to one child and a
 * step-guardian to another (blended families), so these are properties
 * of the relationship, not the Parent record.
 */
export const studentGuardianRelationship = pgTable(
  "student_guardian_relationship",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    parentId: uuid("parent_id")
      .notNull()
      .references(() => parent.id, { onDelete: "restrict" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => student.id, { onDelete: "restrict" }),
    relationship: text("relationship"),
    isEmergencyContact: boolean("is_emergency_contact").notNull().default(false),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
  },
  (table) => [
    index("student_guardian_relationship_parent_id_idx").on(table.parentId),
    index("student_guardian_relationship_student_id_idx").on(table.studentId),
    unique("student_guardian_relationship_unique").on(table.parentId, table.studentId),
  ],
).enableRLS();
