import {
  pgTable,
  uuid,
  text,
  date,
  integer,
  timestamp,
  boolean,
  pgEnum,
  unique,
  index,
} from "drizzle-orm/pg-core";
import { school, branch } from "./platform";
import { academicSession } from "./academic-session";
import { subject } from "./subject";

/**
 * Teacher (Cluster D, staff/HR profile data — 03_DATABASE_ARCHITECTURE.md
 * Section 3.5's pattern extended to staff). Branch-owned directly
 * ("Every Teacher is assigned to one Branch," Task 2.7), same ownership
 * shape as Class/Section - reuses their exact 3-tier access model
 * (Super Admin / School-scoped / Branch-scoped).
 *
 * This is staff PROFILE data, independent of login/auth - a Teacher
 * record here does not create a user_account row. Every prior Phase 2
 * module (School through Subject) has been pure business/HR data with no
 * auth creation; linking a Teacher to a login account is User
 * Management's concern, not named in this task's scope.
 *
 * teacherSubject is the many-to-many "may teach multiple Subjects"
 * junction, scoped by Academic Session (which Subjects a Teacher teaches
 * can change year to year) - same shape as subject.ts's
 * subjectAvailability junction from Task 2.6.
 */
export const genderEnum = pgEnum("teacher_gender", ["male", "female", "other"]);
export const teacherStatusEnum = pgEnum("teacher_status", ["active", "inactive"]);

export const teacher = pgTable(
  "teacher",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => school.id, { onDelete: "restrict" }),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branch.id, { onDelete: "restrict" }),

    teacherCode: text("teacher_code").notNull(),
    employeeId: text("employee_id").notNull(),
    fullName: text("full_name").notNull(),
    gender: genderEnum("gender"),
    dateOfBirth: date("date_of_birth"),
    mobileNumber: text("mobile_number"),
    email: text("email"),
    addressLine1: text("address_line1"),
    addressLine2: text("address_line2"),
    city: text("city"),
    state: text("state"),
    postalCode: text("postal_code"),
    country: text("country"),
    qualification: text("qualification"),
    experienceYears: integer("experience_years"),
    joiningDate: date("joining_date"),
    designation: text("designation"),
    department: text("department"),
    photoFileId: uuid("photo_file_id"),
    status: teacherStatusEnum("status").notNull().default("active"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
    isDeleted: boolean("is_deleted").notNull().default(false),
  },
  (table) => [
    index("teacher_school_id_idx").on(table.schoolId),
    index("teacher_branch_id_idx").on(table.branchId),
    unique("teacher_school_code_unique").on(table.schoolId, table.teacherCode),
    unique("teacher_school_employee_id_unique").on(table.schoolId, table.employeeId),
  ],
).enableRLS();

export const teacherSubject = pgTable(
  "teacher_subject",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    teacherId: uuid("teacher_id")
      .notNull()
      .references(() => teacher.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subject.id, { onDelete: "cascade" }),
    academicSessionId: uuid("academic_session_id")
      .notNull()
      .references(() => academicSession.id, { onDelete: "cascade" }),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
  },
  (table) => [
    index("teacher_subject_teacher_id_idx").on(table.teacherId),
    index("teacher_subject_subject_id_idx").on(table.subjectId),
    unique("teacher_subject_unique").on(table.teacherId, table.subjectId, table.academicSessionId),
  ],
).enableRLS();
