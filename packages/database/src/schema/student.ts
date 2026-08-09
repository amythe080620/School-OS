import {
  pgTable,
  uuid,
  text,
  date,
  timestamp,
  boolean,
  pgEnum,
  unique,
  index,
} from "drizzle-orm/pg-core";
import { school, branch } from "./platform";
import { academicSession } from "./academic-session";
import { schoolClass } from "./class";
import { section } from "./section";

/**
 * Student (Cluster E — Admissions, 03_DATABASE_ARCHITECTURE.md Section
 * 3.6's ownership pattern extended one level deeper than Teacher: School
 * -> Branch -> Academic Session -> Class -> Section, all denormalized
 * onto the Student row directly (same rationale as every prior module).
 *
 * "Parent Mapping" (Task 2.8) is embedded guardian contact fields on this
 * row, not a separate Parent entity/module - a full Parent Management
 * module (with its own login/portal) is not named in this task's scope,
 * matching the same discipline applied to Teacher (Task 2.7).
 */
export const studentGenderEnum = pgEnum("student_gender", ["male", "female", "other"]);
export const studentStatusEnum = pgEnum("student_status", ["active", "inactive"]);

export const student = pgTable(
  "student",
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
    sectionId: uuid("section_id")
      .notNull()
      .references(() => section.id, { onDelete: "restrict" }),

    admissionNumber: text("admission_number").notNull(),
    rollNumber: text("roll_number"),

    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    gender: studentGenderEnum("gender"),
    dateOfBirth: date("date_of_birth"),
    bloodGroup: text("blood_group"),
    nationalId: text("national_id"),
    mobileNumber: text("mobile_number"),
    email: text("email"),
    addressLine1: text("address_line1"),
    addressLine2: text("address_line2"),
    city: text("city"),
    state: text("state"),
    postalCode: text("postal_code"),
    country: text("country"),

    guardianName: text("guardian_name"),
    guardianRelation: text("guardian_relation"),
    guardianMobile: text("guardian_mobile"),
    guardianEmail: text("guardian_email"),

    photoFileId: uuid("photo_file_id"),
    status: studentStatusEnum("status").notNull().default("active"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
    isDeleted: boolean("is_deleted").notNull().default(false),
  },
  (table) => [
    index("student_school_id_idx").on(table.schoolId),
    index("student_branch_id_idx").on(table.branchId),
    index("student_class_id_idx").on(table.classId),
    index("student_section_id_idx").on(table.sectionId),
    unique("student_school_admission_number_unique").on(table.schoolId, table.admissionNumber),
    unique("student_class_session_roll_number_unique").on(
      table.classId,
      table.academicSessionId,
      table.rollNumber,
    ),
  ],
).enableRLS();

/**
 * Student Document (Task 2.8's "Document Upload") - one-to-many, unlike
 * Photo (singular FK on student directly): admission documents naturally
 * come in multiple types, so a junction to file_reference is correct.
 */
export const studentDocument = pgTable(
  "student_document",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => student.id, { onDelete: "cascade" }),
    fileReferenceId: uuid("file_reference_id").notNull(),
    documentType: text("document_type"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
  },
  (table) => [index("student_document_student_id_idx").on(table.studentId)],
).enableRLS();
