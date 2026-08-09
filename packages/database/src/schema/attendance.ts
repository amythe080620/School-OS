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
import { section } from "./section";
import { subject } from "./subject";
import { teacher } from "./teacher";
import { student } from "./student";

/**
 * Attendance (Phase 3, Task 3.1). Locked ER (03_DATABASE_ARCHITECTURE.md
 * Section 3.5): "Section + Subject + Teacher --1--*--> Attendance Record
 * (per session date)". Modeled as a session/header row (the
 * Section+Subject+Teacher+Date composite anchor) plus one
 * attendance_record row per Student within that session - period-wise
 * attendance, matching the locked ER's explicit inclusion of Subject and
 * Teacher in the anchor.
 */
export const attendanceStatusEnum = pgEnum("attendance_status", [
  "present",
  "absent",
  "late",
  "excused",
]);

export const attendanceSession = pgTable(
  "attendance_session",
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
    sectionId: uuid("section_id")
      .notNull()
      .references(() => section.id, { onDelete: "restrict" }),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subject.id, { onDelete: "restrict" }),
    teacherId: uuid("teacher_id").references(() => teacher.id, { onDelete: "set null" }),
    attendanceDate: date("attendance_date").notNull(),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
    isDeleted: boolean("is_deleted").notNull().default(false),
  },
  (table) => [
    index("attendance_session_school_id_idx").on(table.schoolId),
    index("attendance_session_branch_id_idx").on(table.branchId),
    index("attendance_session_section_id_idx").on(table.sectionId),
    unique("attendance_session_section_subject_date_unique").on(
      table.sectionId,
      table.subjectId,
      table.attendanceDate,
    ),
  ],
).enableRLS();

export const attendanceRecord = pgTable(
  "attendance_record",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    attendanceSessionId: uuid("attendance_session_id")
      .notNull()
      .references(() => attendanceSession.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => student.id, { onDelete: "restrict" }),
    status: attendanceStatusEnum("status").notNull(),
    remarks: text("remarks"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
  },
  (table) => [
    index("attendance_record_session_id_idx").on(table.attendanceSessionId),
    index("attendance_record_student_id_idx").on(table.studentId),
    unique("attendance_record_session_student_unique").on(
      table.attendanceSessionId,
      table.studentId,
    ),
  ],
).enableRLS();
