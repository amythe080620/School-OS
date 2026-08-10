import {
  pgTable,
  uuid,
  text,
  date,
  timestamp,
  integer,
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
 * Assessment & Grading (Phase 3, Task 3.2). Locked ER
 * (03_DATABASE_ARCHITECTURE.md Section 3.5): "Section + Subject --1--*-->
 * Exam --1--*--> Exam Result (per Student)" and "Section + Subject
 * --1--*--> Homework/Assignment --1--*--> Homework Submission (per
 * Student)". Same access-model docblock as attendance.ts's Service
 * applies here too (Branch-scoped via user_account.branchId, no
 * Teacher-entity-to-User-account link).
 */

export const examTypeEnum = pgEnum("exam_type", [
  "unit_test",
  "mid_term",
  "final",
  "quiz",
  "other",
]);

export const exam = pgTable(
  "exam",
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
    name: text("name").notNull(),
    examType: examTypeEnum("exam_type").notNull().default("unit_test"),
    examDate: date("exam_date").notNull(),
    maxMarks: integer("max_marks").notNull(),
    passingMarks: integer("passing_marks"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
    isDeleted: boolean("is_deleted").notNull().default(false),
  },
  (table) => [
    index("exam_school_id_idx").on(table.schoolId),
    index("exam_branch_id_idx").on(table.branchId),
    index("exam_section_id_idx").on(table.sectionId),
  ],
).enableRLS();

export const examResult = pgTable(
  "exam_result",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    examId: uuid("exam_id")
      .notNull()
      .references(() => exam.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => student.id, { onDelete: "restrict" }),
    marksObtained: integer("marks_obtained"),
    remarks: text("remarks"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
  },
  (table) => [
    index("exam_result_exam_id_idx").on(table.examId),
    index("exam_result_student_id_idx").on(table.studentId),
    unique("exam_result_exam_student_unique").on(table.examId, table.studentId),
  ],
).enableRLS();

export const homeworkSubmissionStatusEnum = pgEnum("homework_submission_status", [
  "pending",
  "submitted",
  "late",
  "graded",
]);

export const homework = pgTable(
  "homework",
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
    title: text("title").notNull(),
    description: text("description"),
    assignedDate: date("assigned_date").notNull(),
    dueDate: date("due_date").notNull(),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
    isDeleted: boolean("is_deleted").notNull().default(false),
  },
  (table) => [
    index("homework_school_id_idx").on(table.schoolId),
    index("homework_branch_id_idx").on(table.branchId),
    index("homework_section_id_idx").on(table.sectionId),
  ],
).enableRLS();

export const homeworkSubmission = pgTable(
  "homework_submission",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    homeworkId: uuid("homework_id")
      .notNull()
      .references(() => homework.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => student.id, { onDelete: "restrict" }),
    status: homeworkSubmissionStatusEnum("status").notNull().default("pending"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    marksObtained: integer("marks_obtained"),
    feedback: text("feedback"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
  },
  (table) => [
    index("homework_submission_homework_id_idx").on(table.homeworkId),
    index("homework_submission_student_id_idx").on(table.studentId),
    unique("homework_submission_homework_student_unique").on(table.homeworkId, table.studentId),
  ],
).enableRLS();
