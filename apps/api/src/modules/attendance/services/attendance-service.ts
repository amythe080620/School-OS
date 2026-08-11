import {
  findSessionById,
  findSessionBySectionSubjectDate,
  listSessions as repoListSessions,
  insertSession,
  setSessionArchived,
  listRecordsForSession,
  insertRecords,
  updateRecord,
  findRecordById,
  listRecordsForStudent,
  type AttendanceSessionRow,
  type AttendanceRecordRow,
} from "../repositories/attendance-repository";
import { findSectionById } from "../../section/repositories/section-repository";
import { findSubjectById } from "../../subject/repositories/subject-repository";
import { findAcademicSessionById } from "../../academic-session/repositories/academic-session-repository";
import { findStudentById, findStudentsByIds } from "../../student/repositories/student-repository";
import { recordAuthAuditEntry } from "../../auth/audit";
import { raiseNotificationEvent } from "../../notification/services/notification-service";
import { getDatabaseClient, schema } from "@school-os/database";
import { eq, and, inArray } from "drizzle-orm";
import type {
  MarkAttendanceRequest,
  UpdateAttendanceEntryRequest,
  ListAttendanceSessionsQuery,
} from "@school-os/shared-validation";

/**
 * Attendance Service (Phase 3, Task 3.1).
 *
 * Access model: Branch-scoped, matching Class/Section/Teacher/Student's
 * 3-tier shape. The "teacher" role uses the SAME callerBranchId
 * mechanism as branch_head (from user_account.branchId) - there is no
 * Teacher-entity-to-User-account link in this codebase (the same gap
 * already documented for Parent's User Account slot, Task 2.9), so a
 * "teacher" caller's write scope is their own assigned Branch, not a
 * specific Section/Subject assignment. Known simplification for Phase
 * 3's MVP scope, not a redesign of anything locked.
 *
 * Enforces "Section + Subject + Teacher --1--*--> Attendance Record (per
 * session date)" via chain validation in markAttendance plus the DB-level
 * unique constraint on (sectionId, subjectId, attendanceDate).
 *
 * Student/Parent-facing visibility is exposed via
 * getStudentAttendanceHistory, but there is no Student/Parent portal
 * login in this codebase yet (both are stub apps) - reachable only by
 * School/Branch-level callers for now, ready for a future portal.
 *
 * PHASE 4 ADDITION: markAttendance raises a Notification Event
 * ("attendance.student_absent") for any Student marked absent, via the
 * shared Notification Service (Phase 4's locked Acceptance Criteria:
 * "Notification Events fire correctly from at least one representative
 * trigger per prior module"). Recipients are the School Owner/
 * Administrator/Branch Head for that Student's Branch, NOT the
 * Student's Parents - Parent has no User Account link populated yet
 * (the same gap documented in Task 2.9), so notifying "the Parent" isn't
 * actually possible with a real recipient today; admin roles are the
 * genuinely available recipients. This is additive to the locked Task
 * 3.1 module, not a redesign - explicitly requested by this phase's own
 * scope.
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
export class DuplicateAttendanceSessionError extends Error {
  constructor() {
    super("Attendance has already been taken for this Section, Subject, and Date.");
    this.name = "DuplicateAttendanceSessionError";
  }
}
export class StudentNotInSectionError extends Error {
  constructor(studentId: string) {
    super(`Student ${studentId} does not belong to this Section.`);
    this.name = "StudentNotInSectionError";
  }
}
export class AttendanceCrossTenantAccessError extends Error {
  constructor() {
    super("You do not have access to this Attendance record.");
    this.name = "AttendanceCrossTenantAccessError";
  }
}

async function getAccessibleSessionOrThrow(
  sessionId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<AttendanceSessionRow> {
  const row = await findSessionById(sessionId);
  if (!row || row.isDeleted) {
    throw new AttendanceCrossTenantAccessError();
  }
  if (callerIsSuperAdmin) return row;
  if (callerBranchId) {
    if (row.branchId === callerBranchId) return row;
    throw new AttendanceCrossTenantAccessError();
  }
  if (row.schoolId === callerSchoolId) return row;
  throw new AttendanceCrossTenantAccessError();
}

export async function markAttendance(
  input: MarkAttendanceRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<{ session: AttendanceSessionRow; records: AttendanceRecordRow[] }> {
  const sectionRow = await findSectionById(input.sectionId);
  if (!sectionRow || sectionRow.isDeleted) {
    throw new SectionNotFoundError();
  }
  if (!callerIsSuperAdmin) {
    if (callerBranchId) {
      if (sectionRow.branchId !== callerBranchId) throw new AttendanceCrossTenantAccessError();
    } else if (sectionRow.schoolId !== callerSchoolId) {
      throw new AttendanceCrossTenantAccessError();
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

  const existing = await findSessionBySectionSubjectDate(
    input.sectionId,
    input.subjectId,
    input.attendanceDate,
  );
  if (existing && !existing.isDeleted) {
    throw new DuplicateAttendanceSessionError();
  }

  // Bulk-fetch every Student in this batch in one query, then validate
  // in-memory (Phase 7 performance hardening - was one query per entry).
  const studentIds = input.entries.map((e) => e.studentId);
  const studentRows = await findStudentsByIds(studentIds);
  const studentById = new Map(studentRows.map((s) => [s.id, s]));
  for (const entry of input.entries) {
    const studentRow = studentById.get(entry.studentId);
    if (!studentRow || studentRow.isDeleted || studentRow.sectionId !== input.sectionId) {
      throw new StudentNotInSectionError(entry.studentId);
    }
  }

  const session = await insertSession({
    schoolId: sectionRow.schoolId,
    branchId: sectionRow.branchId,
    academicSessionId: input.academicSessionId,
    sectionId: input.sectionId,
    subjectId: input.subjectId,
    teacherId: input.teacherId,
    attendanceDate: input.attendanceDate,
    createdBy: actorUserId,
  });

  const records = await insertRecords(
    input.entries.map((entry) => ({
      attendanceSessionId: session.id,
      studentId: entry.studentId,
      status: entry.status,
      remarks: entry.remarks,
      createdBy: actorUserId,
    })),
  );

  await recordAuthAuditEntry({
    action: "attendance_marked",
    actorUserId,
    schoolId: session.schoolId,
    metadata: {
      sessionId: session.id,
      sectionId: input.sectionId,
      subjectId: input.subjectId,
      attendanceDate: input.attendanceDate,
      studentCount: records.length,
    },
  });

  const absentEntries = input.entries.filter((e) => e.status === "absent");
  if (absentEntries.length > 0) {
    const recipientRows = await getDatabaseClient()
      .select({ userId: schema.userAccount.id })
      .from(schema.userAccount)
      .innerJoin(schema.userRole, eq(schema.userRole.userId, schema.userAccount.id))
      .innerJoin(schema.role, eq(schema.role.id, schema.userRole.roleId))
      .where(
        and(
          eq(schema.userAccount.schoolId, session.schoolId),
          eq(schema.userAccount.isDeleted, false),
          inArray(schema.role.name, ["school_owner", "school_administrator", "branch_head"]),
        ),
      );
    const recipientUserIds = Array.from(new Set(recipientRows.map((r) => r.userId)));

    for (const entry of absentEntries) {
      await raiseNotificationEvent({
        schoolId: session.schoolId,
        branchId: session.branchId,
        sourceModule: "attendance",
        sourceType: "attendance_record",
        sourceId: session.id,
        eventType: `attendance.student_absent.${entry.studentId}`,
        payload: {
          studentId: entry.studentId,
          attendanceDate: input.attendanceDate,
          sectionId: input.sectionId,
        },
        recipientUserIds,
        actorUserId,
      });
    }
  }

  return { session, records };
}

export async function getSessionWithRecords(
  sessionId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  const session = await getAccessibleSessionOrThrow(
    sessionId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );
  const records = await listRecordsForSession(sessionId);
  return { session, records };
}

export async function listSessionsForCaller(
  query: ListAttendanceSessionsQuery,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  if (callerIsSuperAdmin) {
    return repoListSessions(query);
  }
  if (callerBranchId) {
    return repoListSessions(query, undefined, callerBranchId);
  }
  if (!callerSchoolId) return { rows: [], total: 0 };
  return repoListSessions(query, callerSchoolId);
}

export async function updateAttendanceRecord(
  recordId: string,
  patch: UpdateAttendanceEntryRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<AttendanceRecordRow> {
  const existingRecord = await findRecordById(recordId);
  if (!existingRecord) throw new AttendanceCrossTenantAccessError();

  const session = await getAccessibleSessionOrThrow(
    existingRecord.attendanceSessionId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );

  const updated = await updateRecord(recordId, patch, actorUserId);
  if (!updated) throw new AttendanceCrossTenantAccessError();

  await recordAuthAuditEntry({
    action: "attendance_record_updated",
    actorUserId,
    schoolId: session.schoolId,
    metadata: { recordId, sessionId: session.id, fields: Object.keys(patch) },
  });

  return updated;
}

export async function archiveSession(
  sessionId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<AttendanceSessionRow> {
  const session = await getAccessibleSessionOrThrow(
    sessionId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );
  const archived = await setSessionArchived(sessionId, true, actorUserId);
  if (!archived) throw new AttendanceCrossTenantAccessError();
  await recordAuthAuditEntry({
    action: "attendance_session_archived",
    actorUserId,
    schoolId: session.schoolId,
    metadata: { sessionId },
  });
  return archived;
}

export async function restoreSession(
  sessionId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<AttendanceSessionRow> {
  const existing = await findSessionById(sessionId);
  if (!existing) throw new AttendanceCrossTenantAccessError();
  if (!callerIsSuperAdmin) {
    if (callerBranchId) {
      if (existing.branchId !== callerBranchId) throw new AttendanceCrossTenantAccessError();
    } else if (existing.schoolId !== callerSchoolId) {
      throw new AttendanceCrossTenantAccessError();
    }
  }
  const restored = await setSessionArchived(sessionId, false, actorUserId);
  if (!restored) throw new AttendanceCrossTenantAccessError();
  await recordAuthAuditEntry({
    action: "attendance_session_restored",
    actorUserId,
    schoolId: restored.schoolId,
    metadata: { sessionId },
  });
  return restored;
}

/** Student/Parent-facing history - see this module's docblock for the current portal-access limitation. */
export async function getStudentAttendanceHistory(
  studentId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
  fromDate?: string,
  toDate?: string,
) {
  const studentRow = await findStudentById(studentId);
  if (!studentRow || studentRow.isDeleted) {
    throw new AttendanceCrossTenantAccessError();
  }
  if (!callerIsSuperAdmin) {
    if (callerBranchId) {
      if (studentRow.branchId !== callerBranchId) throw new AttendanceCrossTenantAccessError();
    } else if (studentRow.schoolId !== callerSchoolId) {
      throw new AttendanceCrossTenantAccessError();
    }
  }
  return listRecordsForStudent(studentId, fromDate, toDate);
}
