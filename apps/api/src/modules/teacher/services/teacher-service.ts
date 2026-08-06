import {
  findTeacherById,
  findTeacherByCode,
  findTeacherByEmployeeId,
  listTeachers as repoListTeachers,
  insertTeacher,
  updateTeacherRow,
  setTeacherArchived,
  setTeacherStatusRow,
  setTeacherPhoto,
  listTeacherSubjects,
  insertTeacherSubject,
  deleteTeacherSubject,
  type TeacherRow,
} from "../repositories/teacher-repository";
import { findBranchById } from "../../branch/repositories/branch-repository";
import { findSubjectById } from "../../subject/repositories/subject-repository";
import { findAcademicSessionById } from "../../academic-session/repositories/academic-session-repository";
import { recordAuthAuditEntry } from "../../auth/audit";
import type {
  CreateTeacherRequest,
  UpdateTeacherRequest,
  ListTeachersQuery,
  AddTeacherSubjectRequest,
} from "@school-os/shared-validation";

/**
 * Teacher Service (Task 2.7). Reuses Class/Section's exact 3-tier access
 * model (Super Admin / School-scoped / Branch-scoped) - Teacher is
 * Branch-owned directly, identical ownership shape.
 */

export class BranchNotFoundError extends Error {
  constructor() {
    super("The selected Branch does not exist.");
    this.name = "BranchNotFoundError";
  }
}

export class TeacherCodeTakenError extends Error {
  constructor(code: string) {
    super(`The teacher code "${code}" is already in use within this School.`);
    this.name = "TeacherCodeTakenError";
  }
}

export class EmployeeIdTakenError extends Error {
  constructor(employeeId: string) {
    super(`The employee ID "${employeeId}" is already in use within this School.`);
    this.name = "EmployeeIdTakenError";
  }
}

export class CrossTenantTeacherAccessError extends Error {
  constructor() {
    super("You do not have access to this Teacher.");
    this.name = "CrossTenantTeacherAccessError";
  }
}

export class SubjectNotFoundError extends Error {
  constructor() {
    super("The selected Subject does not exist.");
    this.name = "SubjectNotFoundError";
  }
}

export class AcademicSessionNotFoundError extends Error {
  constructor() {
    super("The selected Academic Session does not exist.");
    this.name = "AcademicSessionNotFoundError";
  }
}

async function getAccessibleTeacherOrThrow(
  teacherId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<TeacherRow> {
  const row = await findTeacherById(teacherId);
  if (!row || row.isDeleted) {
    throw new CrossTenantTeacherAccessError();
  }
  if (callerIsSuperAdmin) return row;

  if (callerBranchId) {
    if (row.branchId === callerBranchId) return row;
    throw new CrossTenantTeacherAccessError();
  }

  if (row.schoolId === callerSchoolId) return row;
  throw new CrossTenantTeacherAccessError();
}

export async function createTeacher(
  input: CreateTeacherRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<TeacherRow> {
  const branch = await findBranchById(input.branchId);
  if (!branch || branch.isDeleted) {
    throw new BranchNotFoundError();
  }

  if (!callerIsSuperAdmin) {
    if (callerBranchId) {
      if (branch.id !== callerBranchId) throw new CrossTenantTeacherAccessError();
    } else if (branch.schoolId !== callerSchoolId) {
      throw new CrossTenantTeacherAccessError();
    }
  }

  const [codeTaken, employeeIdTaken] = await Promise.all([
    findTeacherByCode(branch.schoolId, input.teacherCode),
    findTeacherByEmployeeId(branch.schoolId, input.employeeId),
  ]);
  if (codeTaken) throw new TeacherCodeTakenError(input.teacherCode);
  if (employeeIdTaken) throw new EmployeeIdTakenError(input.employeeId);

  const newTeacher = await insertTeacher({
    ...input,
    schoolId: branch.schoolId,
    createdBy: actorUserId,
  });

  await recordAuthAuditEntry({
    action: "teacher_created",
    actorUserId,
    schoolId: newTeacher.schoolId,
    metadata: {
      teacherId: newTeacher.id,
      fullName: newTeacher.fullName,
      teacherCode: newTeacher.teacherCode,
    },
  });

  return newTeacher;
}

export async function getTeacher(
  teacherId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<TeacherRow> {
  return getAccessibleTeacherOrThrow(teacherId, callerSchoolId, callerBranchId, callerIsSuperAdmin);
}

export async function listTeachersForCaller(
  query: ListTeachersQuery,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  if (callerIsSuperAdmin) {
    return repoListTeachers(query);
  }
  if (callerBranchId) {
    return repoListTeachers(query, undefined, callerBranchId);
  }
  if (!callerSchoolId) return { rows: [], total: 0 };
  return repoListTeachers(query, callerSchoolId);
}

export async function updateTeacher(
  teacherId: string,
  patch: UpdateTeacherRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<TeacherRow> {
  const row = await getAccessibleTeacherOrThrow(
    teacherId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );

  if (patch.teacherCode) {
    const existing = await findTeacherByCode(row.schoolId, patch.teacherCode);
    if (existing && existing.id !== teacherId) {
      throw new TeacherCodeTakenError(patch.teacherCode);
    }
  }
  if (patch.employeeId) {
    const existing = await findTeacherByEmployeeId(row.schoolId, patch.employeeId);
    if (existing && existing.id !== teacherId) {
      throw new EmployeeIdTakenError(patch.employeeId);
    }
  }

  const updated = await updateTeacherRow(teacherId, patch, actorUserId);
  if (!updated) throw new CrossTenantTeacherAccessError();

  await recordAuthAuditEntry({
    action: "teacher_updated",
    actorUserId,
    schoolId: updated.schoolId,
    metadata: { teacherId, fields: Object.keys(patch) },
  });

  return updated;
}

export async function setTeacherStatus(
  teacherId: string,
  status: "active" | "inactive",
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<TeacherRow> {
  await getAccessibleTeacherOrThrow(teacherId, callerSchoolId, callerBranchId, callerIsSuperAdmin);
  const updated = await setTeacherStatusRow(teacherId, status, actorUserId);
  if (!updated) throw new CrossTenantTeacherAccessError();
  await recordAuthAuditEntry({
    action: "teacher_status_changed",
    actorUserId,
    schoolId: updated.schoolId,
    metadata: { teacherId, status },
  });
  return updated;
}

export async function setTeacherPhotoReference(
  teacherId: string,
  photoFileId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<void> {
  const row = await getAccessibleTeacherOrThrow(
    teacherId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );
  await setTeacherPhoto(teacherId, photoFileId);
  await recordAuthAuditEntry({
    action: "teacher_photo_updated",
    actorUserId,
    schoolId: row.schoolId,
    metadata: { teacherId },
  });
}

/**
 * Archive — soft delete only (Task 2.7). "Archived Teachers cannot be
 * assigned to Classes or Subjects" - Teacher-to-Class assignment is out
 * of scope for this task; Subject mapping DOES exist in this module (see
 * addTeacherSubject below), which correctly refuses an archived Teacher
 * since getAccessibleTeacherOrThrow rejects isDeleted rows.
 */
export async function archiveTeacher(
  teacherId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<TeacherRow> {
  await getAccessibleTeacherOrThrow(teacherId, callerSchoolId, callerBranchId, callerIsSuperAdmin);
  const archived = await setTeacherArchived(teacherId, true, actorUserId);
  if (!archived) throw new CrossTenantTeacherAccessError();
  await recordAuthAuditEntry({
    action: "teacher_archived",
    actorUserId,
    schoolId: archived.schoolId,
    metadata: { teacherId },
  });
  return archived;
}

export async function restoreTeacher(
  teacherId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<TeacherRow> {
  const existing = await findTeacherById(teacherId);
  if (!existing) throw new CrossTenantTeacherAccessError();
  if (!callerIsSuperAdmin) {
    if (callerBranchId) {
      if (existing.branchId !== callerBranchId) throw new CrossTenantTeacherAccessError();
    } else if (existing.schoolId !== callerSchoolId) {
      throw new CrossTenantTeacherAccessError();
    }
  }

  const restored = await setTeacherArchived(teacherId, false, actorUserId);
  if (!restored) throw new CrossTenantTeacherAccessError();
  await recordAuthAuditEntry({
    action: "teacher_restored",
    actorUserId,
    schoolId: restored.schoolId,
    metadata: { teacherId },
  });
  return restored;
}

// --- Subject mapping ("One Teacher may teach multiple Subjects") ---

export async function getTeacherSubjects(
  teacherId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  await getAccessibleTeacherOrThrow(teacherId, callerSchoolId, callerBranchId, callerIsSuperAdmin);
  return listTeacherSubjects(teacherId);
}

export async function addTeacherSubject(
  teacherId: string,
  input: AddTeacherSubjectRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  const teacherRow = await getAccessibleTeacherOrThrow(
    teacherId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );

  const subjectRow = await findSubjectById(input.subjectId);
  if (!subjectRow || subjectRow.isDeleted || subjectRow.schoolId !== teacherRow.schoolId) {
    throw new SubjectNotFoundError();
  }

  const session = await findAcademicSessionById(input.academicSessionId);
  if (!session || session.isDeleted || session.schoolId !== teacherRow.schoolId) {
    throw new AcademicSessionNotFoundError();
  }

  const mapping = await insertTeacherSubject({
    teacherId,
    subjectId: input.subjectId,
    academicSessionId: input.academicSessionId,
    createdBy: actorUserId,
  });

  await recordAuthAuditEntry({
    action: "teacher_subject_added",
    actorUserId,
    schoolId: teacherRow.schoolId,
    metadata: { teacherId, subjectId: input.subjectId, academicSessionId: input.academicSessionId },
  });

  return mapping;
}

export async function removeTeacherSubject(
  teacherId: string,
  subjectId: string,
  academicSessionId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  const teacherRow = await getAccessibleTeacherOrThrow(
    teacherId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );

  await deleteTeacherSubject(teacherId, subjectId, academicSessionId);

  await recordAuthAuditEntry({
    action: "teacher_subject_removed",
    actorUserId,
    schoolId: teacherRow.schoolId,
    metadata: { teacherId, subjectId, academicSessionId },
  });
}
