import {
  findExamById,
  listExams as repoListExams,
  insertExam,
  updateExamRow,
  setExamArchived,
  listResultsForExam,
  upsertResult,
  listResultsForStudent,
  type ExamRow,
} from "../repositories/exam-repository";
import { findSectionById } from "../../section/repositories/section-repository";
import { findSubjectById } from "../../subject/repositories/subject-repository";
import { findAcademicSessionById } from "../../academic-session/repositories/academic-session-repository";
import { findStudentById, findStudentsByIds } from "../../student/repositories/student-repository";
import { recordAuthAuditEntry } from "../../auth/audit";
import type {
  CreateExamRequest,
  UpdateExamRequest,
  ListExamsQuery,
  RecordExamResultsRequest,
} from "@school-os/shared-validation";

/**
 * Exam Service (Phase 3, Task 3.2). Same access model, chain-validation
 * shape, and Branch/Teacher-scoping rationale as attendance-service.ts's
 * docblock - see that file for the full explanation.
 *
 * "Section + Subject --1--*--> Exam --1--*--> Exam Result (per Student)"
 * (03_DATABASE_ARCHITECTURE.md Section 3.5).
 */

export class SectionNotFoundError extends Error {
  constructor() {
    super("The selected Section does not exist, or does not belong to your School.");
    this.name = "SectionNotFoundError";
  }
}
export class SubjectNotFoundError extends Error {
  constructor() {
    super("The selected Subject does not exist, or is not available to this Section's Branch.");
    this.name = "SubjectNotFoundError";
  }
}
export class AcademicSessionNotFoundError extends Error {
  constructor() {
    super("The selected Academic Session does not exist.");
    this.name = "AcademicSessionNotFoundError";
  }
}
export class StudentNotInSectionError extends Error {
  constructor(studentId: string) {
    super(`Student ${studentId} does not belong to this Exam's Section.`);
    this.name = "StudentNotInSectionError";
  }
}
export class ExamCrossTenantAccessError extends Error {
  constructor() {
    super("You do not have access to this Exam.");
    this.name = "ExamCrossTenantAccessError";
  }
}

async function getAccessibleExamOrThrow(
  examId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<ExamRow> {
  const row = await findExamById(examId);
  if (!row || row.isDeleted) throw new ExamCrossTenantAccessError();
  if (callerIsSuperAdmin) return row;
  if (callerBranchId) {
    if (row.branchId === callerBranchId) return row;
    throw new ExamCrossTenantAccessError();
  }
  if (row.schoolId === callerSchoolId) return row;
  throw new ExamCrossTenantAccessError();
}

export async function createExam(
  input: CreateExamRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<ExamRow> {
  const sectionRow = await findSectionById(input.sectionId);
  if (!sectionRow || sectionRow.isDeleted) throw new SectionNotFoundError();
  if (!callerIsSuperAdmin) {
    if (callerBranchId) {
      if (sectionRow.branchId !== callerBranchId) throw new ExamCrossTenantAccessError();
    } else if (sectionRow.schoolId !== callerSchoolId) {
      throw new ExamCrossTenantAccessError();
    }
  }

  const academicSessionRow = await findAcademicSessionById(input.academicSessionId);
  if (
    !academicSessionRow ||
    academicSessionRow.isDeleted ||
    academicSessionRow.schoolId !== sectionRow.schoolId
  ) {
    throw new AcademicSessionNotFoundError();
  }

  const subjectRow = await findSubjectById(input.subjectId);
  if (!subjectRow || subjectRow.isDeleted || subjectRow.schoolId !== sectionRow.schoolId) {
    throw new SubjectNotFoundError();
  }

  const newExam = await insertExam({
    schoolId: sectionRow.schoolId,
    branchId: sectionRow.branchId,
    academicSessionId: input.academicSessionId,
    sectionId: input.sectionId,
    subjectId: input.subjectId,
    name: input.name,
    examType: input.examType,
    examDate: input.examDate,
    maxMarks: input.maxMarks,
    passingMarks: input.passingMarks,
    createdBy: actorUserId,
  });

  await recordAuthAuditEntry({
    action: "exam_created",
    actorUserId,
    schoolId: newExam.schoolId,
    metadata: {
      examId: newExam.id,
      name: newExam.name,
      sectionId: input.sectionId,
      subjectId: input.subjectId,
    },
  });

  return newExam;
}

export async function getExam(
  examId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<ExamRow> {
  return getAccessibleExamOrThrow(examId, callerSchoolId, callerBranchId, callerIsSuperAdmin);
}

export async function listExamsForCaller(
  query: ListExamsQuery,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  if (callerIsSuperAdmin) return repoListExams(query);
  if (callerBranchId) return repoListExams(query, undefined, callerBranchId);
  if (!callerSchoolId) return { rows: [], total: 0 };
  return repoListExams(query, callerSchoolId);
}

export async function updateExam(
  examId: string,
  patch: UpdateExamRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<ExamRow> {
  await getAccessibleExamOrThrow(examId, callerSchoolId, callerBranchId, callerIsSuperAdmin);
  const updated = await updateExamRow(examId, patch, actorUserId);
  if (!updated) throw new ExamCrossTenantAccessError();
  await recordAuthAuditEntry({
    action: "exam_updated",
    actorUserId,
    schoolId: updated.schoolId,
    metadata: { examId, fields: Object.keys(patch) },
  });
  return updated;
}

export async function archiveExam(
  examId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<ExamRow> {
  const examRow = await getAccessibleExamOrThrow(
    examId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );
  const archived = await setExamArchived(examId, true, actorUserId);
  if (!archived) throw new ExamCrossTenantAccessError();
  await recordAuthAuditEntry({
    action: "exam_archived",
    actorUserId,
    schoolId: examRow.schoolId,
    metadata: { examId },
  });
  return archived;
}

export async function restoreExam(
  examId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<ExamRow> {
  const existing = await findExamById(examId);
  if (!existing) throw new ExamCrossTenantAccessError();
  if (!callerIsSuperAdmin) {
    if (callerBranchId) {
      if (existing.branchId !== callerBranchId) throw new ExamCrossTenantAccessError();
    } else if (existing.schoolId !== callerSchoolId) {
      throw new ExamCrossTenantAccessError();
    }
  }
  const restored = await setExamArchived(examId, false, actorUserId);
  if (!restored) throw new ExamCrossTenantAccessError();
  await recordAuthAuditEntry({
    action: "exam_restored",
    actorUserId,
    schoolId: restored.schoolId,
    metadata: { examId },
  });
  return restored;
}

// --- Results ---

export async function getExamResults(
  examId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  await getAccessibleExamOrThrow(examId, callerSchoolId, callerBranchId, callerIsSuperAdmin);
  return listResultsForExam(examId);
}

export async function recordExamResults(
  examId: string,
  input: RecordExamResultsRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  const examRow = await getAccessibleExamOrThrow(
    examId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );

  // Bulk-fetch every Student in this batch in one query (Phase 7
  // performance hardening - was one query per entry).
  const studentIds = input.entries.map((e) => e.studentId);
  const studentRows = await findStudentsByIds(studentIds);
  const studentById = new Map(studentRows.map((s) => [s.id, s]));
  for (const entry of input.entries) {
    const studentRow = studentById.get(entry.studentId);
    if (!studentRow || studentRow.isDeleted || studentRow.sectionId !== examRow.sectionId) {
      throw new StudentNotInSectionError(entry.studentId);
    }
  }

  const results = await Promise.all(
    input.entries.map((entry) =>
      upsertResult({
        examId,
        studentId: entry.studentId,
        marksObtained: entry.marksObtained,
        remarks: entry.remarks,
        createdBy: actorUserId,
      }),
    ),
  );

  await recordAuthAuditEntry({
    action: "exam_results_recorded",
    actorUserId,
    schoolId: examRow.schoolId,
    metadata: { examId, studentCount: results.length },
  });

  return results;
}

/** Student/Parent-facing results - same portal-access limitation as attendance-service.ts's getStudentAttendanceHistory. */
export async function getStudentExamResults(
  studentId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  const studentRow = await findStudentById(studentId);
  if (!studentRow || studentRow.isDeleted) throw new ExamCrossTenantAccessError();
  if (!callerIsSuperAdmin) {
    if (callerBranchId) {
      if (studentRow.branchId !== callerBranchId) throw new ExamCrossTenantAccessError();
    } else if (studentRow.schoolId !== callerSchoolId) {
      throw new ExamCrossTenantAccessError();
    }
  }
  return listResultsForStudent(studentId);
}
