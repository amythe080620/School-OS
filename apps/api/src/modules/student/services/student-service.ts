import {
  findStudentById,
  findStudentByAdmissionNumber,
  findStudentByRollNumber,
  countAllStudentsForSchool,
  listStudents as repoListStudents,
  insertStudent,
  updateStudentRow,
  setStudentArchived,
  setStudentStatusRow,
  setStudentPhoto,
  listStudentDocuments,
  insertStudentDocument,
  deleteStudentDocument,
  type StudentRow,
} from "../repositories/student-repository";
import { findBranchById } from "../../branch/repositories/branch-repository";
import { findAcademicSessionById } from "../../academic-session/repositories/academic-session-repository";
import { findClassById } from "../../class/repositories/class-repository";
import { findSectionById } from "../../section/repositories/section-repository";
import { recordAuthAuditEntry } from "../../auth/audit";
import type {
  CreateStudentRequest,
  UpdateStudentRequest,
  ListStudentsQuery,
} from "@school-os/shared-validation";

/**
 * Student Service (Task 2.8). Reuses Class/Section/Teacher's exact
 * 3-tier access model - Student is Branch-owned directly. The chain
 * validation here is one level deeper than any prior module: Branch,
 * Academic Session, Class, and Section must all mutually agree (same
 * School, and Class/Section must belong to the SAME Branch/Session
 * pairing) - same reasoning already established for Class's
 * Branch+Session pairing check (Task 2.4) and Section's Class-derivation
 * (Task 2.5).
 */

export class BranchNotFoundError extends Error {
  constructor() {
    super("The selected Branch does not exist.");
    this.name = "BranchNotFoundError";
  }
}
export class AcademicSessionNotFoundError extends Error {
  constructor() {
    super("The selected Academic Session does not exist.");
    this.name = "AcademicSessionNotFoundError";
  }
}
export class ClassNotFoundError extends Error {
  constructor() {
    super("The selected Class does not exist, or does not belong to the selected Branch/Session.");
    this.name = "ClassNotFoundError";
  }
}
export class SectionNotFoundError extends Error {
  constructor() {
    super("The selected Section does not exist, or does not belong to the selected Class.");
    this.name = "SectionNotFoundError";
  }
}
export class RollNumberTakenError extends Error {
  constructor(rollNumber: string) {
    super(
      `Roll number "${rollNumber}" is already in use within this Class for this Academic Session.`,
    );
    this.name = "RollNumberTakenError";
  }
}
export class CrossTenantStudentAccessError extends Error {
  constructor() {
    super("You do not have access to this Student.");
    this.name = "CrossTenantStudentAccessError";
  }
}

async function getAccessibleStudentOrThrow(
  studentId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<StudentRow> {
  const row = await findStudentById(studentId);
  if (!row || row.isDeleted) {
    throw new CrossTenantStudentAccessError();
  }
  if (callerIsSuperAdmin) return row;

  if (callerBranchId) {
    if (row.branchId === callerBranchId) return row;
    throw new CrossTenantStudentAccessError();
  }

  if (row.schoolId === callerSchoolId) return row;
  throw new CrossTenantStudentAccessError();
}

/** Task 2.8's "Admission Number Generation" — ADM-{sequence}, retried on conflict for safety under concurrent admissions. */
async function generateUniqueAdmissionNumber(schoolId: string): Promise<string> {
  const MAX_ATTEMPTS = 5;
  let attempt = 0;
  while (attempt < MAX_ATTEMPTS) {
    const sequence = (await countAllStudentsForSchool(schoolId)) + 1 + attempt;
    const candidate = `ADM-${String(sequence).padStart(5, "0")}`;
    const existing = await findStudentByAdmissionNumber(schoolId, candidate);
    if (!existing) return candidate;
    attempt += 1;
  }
  throw new Error("Could not generate a unique admission number after multiple attempts.");
}

export async function createStudent(
  input: CreateStudentRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<StudentRow> {
  const branch = await findBranchById(input.branchId);
  if (!branch || branch.isDeleted) throw new BranchNotFoundError();

  if (!callerIsSuperAdmin) {
    if (callerBranchId) {
      if (branch.id !== callerBranchId) throw new CrossTenantStudentAccessError();
    } else if (branch.schoolId !== callerSchoolId) {
      throw new CrossTenantStudentAccessError();
    }
  }

  const session = await findAcademicSessionById(input.academicSessionId);
  if (!session || session.isDeleted || session.schoolId !== branch.schoolId) {
    throw new AcademicSessionNotFoundError();
  }

  const schoolClass = await findClassById(input.classId);
  if (
    !schoolClass ||
    schoolClass.isDeleted ||
    schoolClass.branchId !== input.branchId ||
    schoolClass.academicSessionId !== input.academicSessionId
  ) {
    throw new ClassNotFoundError();
  }

  const sectionRow = await findSectionById(input.sectionId);
  if (!sectionRow || sectionRow.isDeleted || sectionRow.classId !== input.classId) {
    throw new SectionNotFoundError();
  }

  if (input.rollNumber) {
    const rollTaken = await findStudentByRollNumber(
      input.classId,
      input.academicSessionId,
      input.rollNumber,
    );
    if (rollTaken) throw new RollNumberTakenError(input.rollNumber);
  }

  const admissionNumber = await generateUniqueAdmissionNumber(branch.schoolId);

  const newStudent = await insertStudent({
    ...input,
    schoolId: branch.schoolId,
    admissionNumber,
    createdBy: actorUserId,
  });

  await recordAuthAuditEntry({
    action: "student_admitted",
    actorUserId,
    schoolId: newStudent.schoolId,
    metadata: {
      studentId: newStudent.id,
      firstName: newStudent.firstName,
      lastName: newStudent.lastName,
      admissionNumber: newStudent.admissionNumber,
    },
  });

  return newStudent;
}

export async function getStudent(
  studentId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<StudentRow> {
  return getAccessibleStudentOrThrow(studentId, callerSchoolId, callerBranchId, callerIsSuperAdmin);
}

export async function listStudentsForCaller(
  query: ListStudentsQuery,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  if (callerIsSuperAdmin) {
    return repoListStudents(query);
  }
  if (callerBranchId) {
    return repoListStudents(query, undefined, callerBranchId);
  }
  if (!callerSchoolId) return { rows: [], total: 0 };
  return repoListStudents(query, callerSchoolId);
}

export async function updateStudent(
  studentId: string,
  patch: UpdateStudentRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<StudentRow> {
  const row = await getAccessibleStudentOrThrow(
    studentId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );

  if (patch.rollNumber) {
    const existing = await findStudentByRollNumber(
      row.classId,
      row.academicSessionId,
      patch.rollNumber,
    );
    if (existing && existing.id !== studentId) {
      throw new RollNumberTakenError(patch.rollNumber);
    }
  }

  const updated = await updateStudentRow(studentId, patch, actorUserId);
  if (!updated) throw new CrossTenantStudentAccessError();

  await recordAuthAuditEntry({
    action: "student_updated",
    actorUserId,
    schoolId: updated.schoolId,
    metadata: { studentId, fields: Object.keys(patch) },
  });

  return updated;
}

export async function setStudentStatus(
  studentId: string,
  status: "active" | "inactive",
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<StudentRow> {
  await getAccessibleStudentOrThrow(studentId, callerSchoolId, callerBranchId, callerIsSuperAdmin);
  const updated = await setStudentStatusRow(studentId, status, actorUserId);
  if (!updated) throw new CrossTenantStudentAccessError();
  await recordAuthAuditEntry({
    action: "student_status_changed",
    actorUserId,
    schoolId: updated.schoolId,
    metadata: { studentId, status },
  });
  return updated;
}

export async function setStudentPhotoReference(
  studentId: string,
  photoFileId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<void> {
  const row = await getAccessibleStudentOrThrow(
    studentId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );
  await setStudentPhoto(studentId, photoFileId);
  await recordAuthAuditEntry({
    action: "student_photo_updated",
    actorUserId,
    schoolId: row.schoolId,
    metadata: { studentId },
  });
}

export async function archiveStudent(
  studentId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<StudentRow> {
  await getAccessibleStudentOrThrow(studentId, callerSchoolId, callerBranchId, callerIsSuperAdmin);
  const archived = await setStudentArchived(studentId, true, actorUserId);
  if (!archived) throw new CrossTenantStudentAccessError();
  await recordAuthAuditEntry({
    action: "student_archived",
    actorUserId,
    schoolId: archived.schoolId,
    metadata: { studentId },
  });
  return archived;
}

export async function restoreStudent(
  studentId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<StudentRow> {
  const existing = await findStudentById(studentId);
  if (!existing) throw new CrossTenantStudentAccessError();
  if (!callerIsSuperAdmin) {
    if (callerBranchId) {
      if (existing.branchId !== callerBranchId) throw new CrossTenantStudentAccessError();
    } else if (existing.schoolId !== callerSchoolId) {
      throw new CrossTenantStudentAccessError();
    }
  }

  const restored = await setStudentArchived(studentId, false, actorUserId);
  if (!restored) throw new CrossTenantStudentAccessError();
  await recordAuthAuditEntry({
    action: "student_restored",
    actorUserId,
    schoolId: restored.schoolId,
    metadata: { studentId },
  });
  return restored;
}

// --- Documents ---

export async function getStudentDocuments(
  studentId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  await getAccessibleStudentOrThrow(studentId, callerSchoolId, callerBranchId, callerIsSuperAdmin);
  return listStudentDocuments(studentId);
}

export async function addStudentDocument(
  studentId: string,
  fileReferenceId: string,
  documentType: string | undefined,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  const row = await getAccessibleStudentOrThrow(
    studentId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );
  const doc = await insertStudentDocument({
    studentId,
    fileReferenceId,
    documentType,
    createdBy: actorUserId,
  });
  await recordAuthAuditEntry({
    action: "student_document_added",
    actorUserId,
    schoolId: row.schoolId,
    metadata: { studentId, documentId: doc.id, documentType },
  });
  return doc;
}

export async function removeStudentDocument(
  studentId: string,
  documentId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  const row = await getAccessibleStudentOrThrow(
    studentId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );
  await deleteStudentDocument(documentId, studentId);
  await recordAuthAuditEntry({
    action: "student_document_removed",
    actorUserId,
    schoolId: row.schoolId,
    metadata: { studentId, documentId },
  });
}
