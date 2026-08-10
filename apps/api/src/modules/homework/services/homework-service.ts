import {
  findHomeworkById,
  listHomeworkRows,
  insertHomework,
  updateHomeworkRow,
  setHomeworkArchived,
  listSubmissionsForHomework,
  insertPendingSubmissions,
  findSubmissionById,
  updateSubmission,
  listSubmissionsForStudent,
  type HomeworkRow,
} from "../repositories/homework-repository";
import { findSectionById } from "../../section/repositories/section-repository";
import { findSubjectById } from "../../subject/repositories/subject-repository";
import { findAcademicSessionById } from "../../academic-session/repositories/academic-session-repository";
import { findStudentById } from "../../student/repositories/student-repository";
import { listStudentsForCaller } from "../../student/services/student-service";
import { recordAuthAuditEntry } from "../../auth/audit";
import type {
  CreateHomeworkRequest,
  UpdateHomeworkRequest,
  ListHomeworkQuery,
  UpdateHomeworkSubmissionRequest,
} from "@school-os/shared-validation";

/**
 * Homework Service (Phase 3, Task 3.2). Same access model as
 * attendance-service.ts's docblock. "Section + Subject --1--*-->
 * Homework/Assignment --1--*--> Homework Submission (per Student)"
 * (03_DATABASE_ARCHITECTURE.md Section 3.5) - on creation, a "pending"
 * submission row is auto-created for every Student currently in the
 * Section, so tracking exists from day one without a separate manual
 * step (same "roster snapshot" pattern already used by Attendance's
 * markAttendance, applied here to submission tracking).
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
export class HomeworkCrossTenantAccessError extends Error {
  constructor() {
    super("You do not have access to this Homework.");
    this.name = "HomeworkCrossTenantAccessError";
  }
}
export class SubmissionNotFoundError extends Error {
  constructor() {
    super("This Homework submission was not found.");
    this.name = "SubmissionNotFoundError";
  }
}

async function getAccessibleHomeworkOrThrow(
  homeworkId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<HomeworkRow> {
  const row = await findHomeworkById(homeworkId);
  if (!row || row.isDeleted) throw new HomeworkCrossTenantAccessError();
  if (callerIsSuperAdmin) return row;
  if (callerBranchId) {
    if (row.branchId === callerBranchId) return row;
    throw new HomeworkCrossTenantAccessError();
  }
  if (row.schoolId === callerSchoolId) return row;
  throw new HomeworkCrossTenantAccessError();
}

export async function createHomework(
  input: CreateHomeworkRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<{ homework: HomeworkRow; submissionCount: number }> {
  const sectionRow = await findSectionById(input.sectionId);
  if (!sectionRow || sectionRow.isDeleted) throw new SectionNotFoundError();
  if (!callerIsSuperAdmin) {
    if (callerBranchId) {
      if (sectionRow.branchId !== callerBranchId) throw new HomeworkCrossTenantAccessError();
    } else if (sectionRow.schoolId !== callerSchoolId) {
      throw new HomeworkCrossTenantAccessError();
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

  const newHomework = await insertHomework({
    schoolId: sectionRow.schoolId,
    branchId: sectionRow.branchId,
    academicSessionId: input.academicSessionId,
    sectionId: input.sectionId,
    subjectId: input.subjectId,
    teacherId: input.teacherId,
    title: input.title,
    description: input.description,
    assignedDate: input.assignedDate,
    dueDate: input.dueDate,
    createdBy: actorUserId,
  });

  const roster = await listStudentsForCaller(
    {
      page: 1,
      pageSize: 500,
      includeArchived: false,
      sortBy: "firstName",
      sortOrder: "asc",
      sectionId: input.sectionId,
    },
    sectionRow.schoolId,
    sectionRow.branchId,
    true,
  );
  const submissions =
    roster.rows.length > 0
      ? await insertPendingSubmissions(
          roster.rows.map((s) => ({
            homeworkId: newHomework.id,
            studentId: s.id,
            createdBy: actorUserId,
          })),
        )
      : [];

  await recordAuthAuditEntry({
    action: "homework_assigned",
    actorUserId,
    schoolId: newHomework.schoolId,
    metadata: {
      homeworkId: newHomework.id,
      title: newHomework.title,
      studentCount: submissions.length,
    },
  });

  return { homework: newHomework, submissionCount: submissions.length };
}

export async function getHomework(
  homeworkId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<HomeworkRow> {
  return getAccessibleHomeworkOrThrow(
    homeworkId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );
}

export async function listHomeworkForCaller(
  query: ListHomeworkQuery,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  if (callerIsSuperAdmin) return listHomeworkRows(query);
  if (callerBranchId) return listHomeworkRows(query, undefined, callerBranchId);
  if (!callerSchoolId) return { rows: [], total: 0 };
  return listHomeworkRows(query, callerSchoolId);
}

export async function updateHomework(
  homeworkId: string,
  patch: UpdateHomeworkRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<HomeworkRow> {
  await getAccessibleHomeworkOrThrow(
    homeworkId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );
  const updated = await updateHomeworkRow(homeworkId, patch, actorUserId);
  if (!updated) throw new HomeworkCrossTenantAccessError();
  await recordAuthAuditEntry({
    action: "homework_updated",
    actorUserId,
    schoolId: updated.schoolId,
    metadata: { homeworkId, fields: Object.keys(patch) },
  });
  return updated;
}

export async function archiveHomework(
  homeworkId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<HomeworkRow> {
  const homeworkRow = await getAccessibleHomeworkOrThrow(
    homeworkId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );
  const archived = await setHomeworkArchived(homeworkId, true, actorUserId);
  if (!archived) throw new HomeworkCrossTenantAccessError();
  await recordAuthAuditEntry({
    action: "homework_archived",
    actorUserId,
    schoolId: homeworkRow.schoolId,
    metadata: { homeworkId },
  });
  return archived;
}

export async function restoreHomework(
  homeworkId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<HomeworkRow> {
  const existing = await findHomeworkById(homeworkId);
  if (!existing) throw new HomeworkCrossTenantAccessError();
  if (!callerIsSuperAdmin) {
    if (callerBranchId) {
      if (existing.branchId !== callerBranchId) throw new HomeworkCrossTenantAccessError();
    } else if (existing.schoolId !== callerSchoolId) {
      throw new HomeworkCrossTenantAccessError();
    }
  }
  const restored = await setHomeworkArchived(homeworkId, false, actorUserId);
  if (!restored) throw new HomeworkCrossTenantAccessError();
  await recordAuthAuditEntry({
    action: "homework_restored",
    actorUserId,
    schoolId: restored.schoolId,
    metadata: { homeworkId },
  });
  return restored;
}

// --- Submissions ---

export async function getHomeworkSubmissions(
  homeworkId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  await getAccessibleHomeworkOrThrow(
    homeworkId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );
  return listSubmissionsForHomework(homeworkId);
}

export async function updateHomeworkSubmission(
  submissionId: string,
  patch: UpdateHomeworkSubmissionRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  const submissionRow = await findSubmissionById(submissionId);
  if (!submissionRow) throw new SubmissionNotFoundError();

  const homeworkRow = await getAccessibleHomeworkOrThrow(
    submissionRow.homeworkId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );

  const patchWithTimestamp =
    patch.status === "submitted" && submissionRow.status === "pending"
      ? { ...patch, submittedAt: new Date() }
      : patch;

  const updated = await updateSubmission(submissionId, patchWithTimestamp, actorUserId);
  if (!updated) throw new SubmissionNotFoundError();

  await recordAuthAuditEntry({
    action: "homework_submission_updated",
    actorUserId,
    schoolId: homeworkRow.schoolId,
    metadata: { submissionId, homeworkId: submissionRow.homeworkId, fields: Object.keys(patch) },
  });

  return updated;
}

/** Student/Parent-facing submissions - same portal-access limitation as attendance-service.ts's getStudentAttendanceHistory. */
export async function getStudentHomeworkSubmissions(
  studentId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  const studentRow = await findStudentById(studentId);
  if (!studentRow || studentRow.isDeleted) throw new HomeworkCrossTenantAccessError();
  if (!callerIsSuperAdmin) {
    if (callerBranchId) {
      if (studentRow.branchId !== callerBranchId) throw new HomeworkCrossTenantAccessError();
    } else if (studentRow.schoolId !== callerSchoolId) {
      throw new HomeworkCrossTenantAccessError();
    }
  }
  return listSubmissionsForStudent(studentId);
}
