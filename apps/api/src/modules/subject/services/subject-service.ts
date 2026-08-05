import {
  findSubjectById,
  findSubjectByCode,
  listSubjects as repoListSubjects,
  insertSubject,
  updateSubjectRow,
  setSubjectArchived,
  setSubjectStatusRow,
  listSubjectAvailability,
  insertSubjectAvailability,
  deleteSubjectAvailability,
  type SubjectRow,
} from "../repositories/subject-repository";
import { findBranchById } from "../../branch/repositories/branch-repository";
import { findAcademicSessionById } from "../../academic-session/repositories/academic-session-repository";
import { recordAuthAuditEntry } from "../../auth/audit";
import type {
  CreateSubjectRequest,
  UpdateSubjectRequest,
  ListSubjectsQuery,
  AddSubjectAvailabilityRequest,
} from "@school-os/shared-validation";

/**
 * Subject Service (Task 2.6).
 *
 * Access model deliberately simpler than Class/Section's 3-tier one:
 * Subject is School-owned directly (03_DATABASE_ARCHITECTURE.md Section
 * 3.5 / Task 2.6's business rules), not Branch-owned. A Branch-scoped
 * caller's visibility is governed by the availability junction (which
 * Subjects are mapped to their Branch) as a list FILTER, not a
 * tenant-match rejection - matching the read-only permission grant Branch
 * Head holds for Subject (subject:read only, no create/update/delete).
 *
 * Subject creation always targets the CALLER's own School - there is no
 * "select a School" step the way Class/Section's Create form has for
 * Super Admin, since a Super Admin has no School context of their own
 * (schoolId is null by definition, 03_DATABASE_ARCHITECTURE.md
 * Section 3.3) and Task 2.6 names only School Admin/Branch as this
 * module's callers, not a cross-School Super Admin authoring flow.
 */

export class SubjectCodeTakenError extends Error {
  constructor(code: string) {
    super(`The code "${code}" is already in use within this School.`);
    this.name = "SubjectCodeTakenError";
  }
}

export class CrossTenantSubjectAccessError extends Error {
  constructor() {
    super("You do not have access to this Subject.");
    this.name = "CrossTenantSubjectAccessError";
  }
}

export class NoSchoolContextError extends Error {
  constructor() {
    super("Subject creation requires an active School context.");
    this.name = "NoSchoolContextError";
  }
}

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

async function getAccessibleSubjectOrThrow(
  subjectId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<SubjectRow> {
  const row = await findSubjectById(subjectId);
  if (!row || row.isDeleted) {
    throw new CrossTenantSubjectAccessError();
  }
  if (!callerIsSuperAdmin && row.schoolId !== callerSchoolId) {
    throw new CrossTenantSubjectAccessError();
  }
  return row;
}

export async function createSubject(
  input: CreateSubjectRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<SubjectRow> {
  if (!callerSchoolId) {
    // Applies equally to Super Admin (whose schoolId is always null) as
    // to any other caller with no School context - see this file's
    // docblock for why Subject creation has no cross-School authoring
    // path, unlike Class/Section's Super-Admin School-selector.
    throw new NoSchoolContextError();
  }
  void callerIsSuperAdmin; // reserved for a future cross-School authoring flow, not used by this rule

  const existing = await findSubjectByCode(callerSchoolId, input.code);
  if (existing) {
    throw new SubjectCodeTakenError(input.code);
  }

  const newSubject = await insertSubject({
    ...input,
    schoolId: callerSchoolId,
    createdBy: actorUserId,
  });

  await recordAuthAuditEntry({
    action: "subject_created",
    actorUserId,
    schoolId: newSubject.schoolId,
    metadata: { subjectId: newSubject.id, name: newSubject.name, code: newSubject.code },
  });

  return newSubject;
}

export async function getSubject(
  subjectId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<SubjectRow> {
  return getAccessibleSubjectOrThrow(subjectId, callerSchoolId, callerIsSuperAdmin);
}

export async function listSubjectsForCaller(
  query: ListSubjectsQuery,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  if (callerIsSuperAdmin) {
    return repoListSubjects(query);
  }
  if (!callerSchoolId) return { rows: [], total: 0 };
  return repoListSubjects(query, callerSchoolId, callerBranchId ?? undefined);
}

export async function updateSubject(
  subjectId: string,
  patch: UpdateSubjectRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<SubjectRow> {
  const row = await getAccessibleSubjectOrThrow(subjectId, callerSchoolId, callerIsSuperAdmin);

  if (patch.code) {
    const existing = await findSubjectByCode(row.schoolId, patch.code);
    if (existing && existing.id !== subjectId) {
      throw new SubjectCodeTakenError(patch.code);
    }
  }

  const updated = await updateSubjectRow(subjectId, patch, actorUserId);
  if (!updated) throw new CrossTenantSubjectAccessError();

  await recordAuthAuditEntry({
    action: "subject_updated",
    actorUserId,
    schoolId: updated.schoolId,
    metadata: { subjectId, fields: Object.keys(patch) },
  });

  return updated;
}

export async function setSubjectStatus(
  subjectId: string,
  status: "active" | "inactive",
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<SubjectRow> {
  await getAccessibleSubjectOrThrow(subjectId, callerSchoolId, callerIsSuperAdmin);
  const updated = await setSubjectStatusRow(subjectId, status, actorUserId);
  if (!updated) throw new CrossTenantSubjectAccessError();
  await recordAuthAuditEntry({
    action: "subject_status_changed",
    actorUserId,
    schoolId: updated.schoolId,
    metadata: { subjectId, status },
  });
  return updated;
}

/**
 * Archive — soft delete only (Task 2.6). "Archived Subjects cannot be
 * assigned to Classes or Teachers" has no enforcement point yet (Teacher
 * Assignment is out of scope for this task) - same documented precondition
 * pattern as Task 2.4/2.5's equivalent rules.
 */
export async function archiveSubject(
  subjectId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<SubjectRow> {
  await getAccessibleSubjectOrThrow(subjectId, callerSchoolId, callerIsSuperAdmin);
  const archived = await setSubjectArchived(subjectId, true, actorUserId);
  if (!archived) throw new CrossTenantSubjectAccessError();
  await recordAuthAuditEntry({
    action: "subject_archived",
    actorUserId,
    schoolId: archived.schoolId,
    metadata: { subjectId },
  });
  return archived;
}

export async function restoreSubject(
  subjectId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<SubjectRow> {
  const existing = await findSubjectById(subjectId);
  if (!existing) throw new CrossTenantSubjectAccessError();
  if (!callerIsSuperAdmin && existing.schoolId !== callerSchoolId) {
    throw new CrossTenantSubjectAccessError();
  }

  const restored = await setSubjectArchived(subjectId, false, actorUserId);
  if (!restored) throw new CrossTenantSubjectAccessError();
  await recordAuthAuditEntry({
    action: "subject_restored",
    actorUserId,
    schoolId: restored.schoolId,
    metadata: { subjectId },
  });
  return restored;
}

// --- Availability (Branch + Academic Session mapping) ---

export async function getSubjectAvailability(
  subjectId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
) {
  await getAccessibleSubjectOrThrow(subjectId, callerSchoolId, callerIsSuperAdmin);
  return listSubjectAvailability(subjectId);
}

export async function addSubjectAvailability(
  subjectId: string,
  input: AddSubjectAvailabilityRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
) {
  const subjectRow = await getAccessibleSubjectOrThrow(
    subjectId,
    callerSchoolId,
    callerIsSuperAdmin,
  );

  const branch = await findBranchById(input.branchId);
  if (!branch || branch.isDeleted || branch.schoolId !== subjectRow.schoolId) {
    throw new BranchNotFoundError();
  }

  const session = await findAcademicSessionById(input.academicSessionId);
  if (!session || session.isDeleted || session.schoolId !== subjectRow.schoolId) {
    throw new AcademicSessionNotFoundError();
  }

  const availability = await insertSubjectAvailability({
    subjectId,
    branchId: input.branchId,
    academicSessionId: input.academicSessionId,
    createdBy: actorUserId,
  });

  await recordAuthAuditEntry({
    action: "subject_availability_added",
    actorUserId,
    schoolId: subjectRow.schoolId,
    metadata: { subjectId, branchId: input.branchId, academicSessionId: input.academicSessionId },
  });

  return availability;
}

export async function removeSubjectAvailability(
  subjectId: string,
  branchId: string,
  academicSessionId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
) {
  const subjectRow = await getAccessibleSubjectOrThrow(
    subjectId,
    callerSchoolId,
    callerIsSuperAdmin,
  );

  await deleteSubjectAvailability(subjectId, branchId, academicSessionId);

  await recordAuthAuditEntry({
    action: "subject_availability_removed",
    actorUserId,
    schoolId: subjectRow.schoolId,
    metadata: { subjectId, branchId, academicSessionId },
  });
}
