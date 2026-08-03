import {
  findClassById,
  findClassByCode,
  listClasses as repoListClasses,
  insertClass,
  updateClassRow,
  setClassArchived,
  setClassStatusRow,
  type ClassRow,
} from "../repositories/class-repository";
import { findBranchById } from "../../branch/repositories/branch-repository";
import { findAcademicSessionById } from "../../academic-session/repositories/academic-session-repository";
import { recordAuthAuditEntry } from "../../auth/audit";
import type {
  CreateClassRequest,
  UpdateClassRequest,
  ListClassesQuery,
} from "@school-os/shared-validation";

/**
 * Class Service (Task 2.4). Reuses Branch's exact 3-tier access model
 * (Super Admin / School-scoped / Branch-scoped via callerBranchId) - Class
 * is Branch-scoped (03_DATABASE_ARCHITECTURE.md Section 3.5), same
 * ownership shape as Branch itself.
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

export class ClassCodeTakenError extends Error {
  constructor(code: string) {
    super(`The code "${code}" is already in use within this Branch and Academic Session.`);
    this.name = "ClassCodeTakenError";
  }
}

export class CrossTenantClassAccessError extends Error {
  constructor() {
    super("You do not have access to this Class.");
    this.name = "CrossTenantClassAccessError";
  }
}

async function getAccessibleClassOrThrow(
  classId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<ClassRow> {
  const row = await findClassById(classId);
  if (!row || row.isDeleted) {
    throw new CrossTenantClassAccessError();
  }
  if (callerIsSuperAdmin) return row;

  if (callerBranchId) {
    if (row.branchId === callerBranchId) return row;
    throw new CrossTenantClassAccessError();
  }

  if (row.schoolId === callerSchoolId) return row;
  throw new CrossTenantClassAccessError();
}

export async function createClass(
  input: CreateClassRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<ClassRow> {
  const branch = await findBranchById(input.branchId);
  if (!branch || branch.isDeleted) {
    throw new BranchNotFoundError();
  }

  if (!callerIsSuperAdmin) {
    if (callerBranchId) {
      if (branch.id !== callerBranchId) throw new CrossTenantClassAccessError();
    } else if (branch.schoolId !== callerSchoolId) {
      throw new CrossTenantClassAccessError();
    }
  }

  const session = await findAcademicSessionById(input.academicSessionId);
  if (!session || session.isDeleted || session.schoolId !== branch.schoolId) {
    throw new AcademicSessionNotFoundError();
  }

  const existing = await findClassByCode(input.branchId, input.academicSessionId, input.code);
  if (existing) {
    throw new ClassCodeTakenError(input.code);
  }

  const schoolClass = await insertClass({
    schoolId: branch.schoolId,
    branchId: input.branchId,
    academicSessionId: input.academicSessionId,
    name: input.name,
    code: input.code,
    displayOrder: input.displayOrder,
    capacity: input.capacity,
    createdBy: actorUserId,
  });

  await recordAuthAuditEntry({
    action: "class_created",
    actorUserId,
    schoolId: schoolClass.schoolId,
    metadata: { classId: schoolClass.id, name: schoolClass.name, code: schoolClass.code },
  });

  return schoolClass;
}

export async function getClass(
  classId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<ClassRow> {
  return getAccessibleClassOrThrow(classId, callerSchoolId, callerBranchId, callerIsSuperAdmin);
}

export async function listClassesForCaller(
  query: ListClassesQuery,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  if (callerIsSuperAdmin) {
    return repoListClasses(query);
  }
  if (callerBranchId) {
    return repoListClasses(query, undefined, callerBranchId);
  }
  if (!callerSchoolId) return { rows: [], total: 0 };
  return repoListClasses(query, callerSchoolId);
}

export async function updateClass(
  classId: string,
  patch: UpdateClassRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<ClassRow> {
  const row = await getAccessibleClassOrThrow(
    classId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );

  if (patch.code) {
    const existing = await findClassByCode(row.branchId, row.academicSessionId, patch.code);
    if (existing && existing.id !== classId) {
      throw new ClassCodeTakenError(patch.code);
    }
  }

  const updated = await updateClassRow(classId, patch, actorUserId);
  if (!updated) throw new CrossTenantClassAccessError();

  await recordAuthAuditEntry({
    action: "class_updated",
    actorUserId,
    schoolId: updated.schoolId,
    metadata: { classId, fields: Object.keys(patch) },
  });

  return updated;
}

export async function setClassStatus(
  classId: string,
  status: "active" | "inactive",
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<ClassRow> {
  await getAccessibleClassOrThrow(classId, callerSchoolId, callerBranchId, callerIsSuperAdmin);
  const updated = await setClassStatusRow(classId, status, actorUserId);
  if (!updated) throw new CrossTenantClassAccessError();
  await recordAuthAuditEntry({
    action: "class_status_changed",
    actorUserId,
    schoolId: updated.schoolId,
    metadata: { classId, status },
  });
  return updated;
}

/**
 * Archive — soft delete only ("Deleting is not allowed; only Soft
 * Delete," Task 2.4). "Archived Classes cannot accept new Sections" has
 * no enforcement point yet (Section Management is out of scope for this
 * task) - the precondition this rule implies is a natural fit for that
 * future task's Service, not fabricated here without a concrete Section
 * entity to check against.
 */
export async function archiveClass(
  classId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<ClassRow> {
  await getAccessibleClassOrThrow(classId, callerSchoolId, callerBranchId, callerIsSuperAdmin);
  const archived = await setClassArchived(classId, true, actorUserId);
  if (!archived) throw new CrossTenantClassAccessError();
  await recordAuthAuditEntry({
    action: "class_archived",
    actorUserId,
    schoolId: archived.schoolId,
    metadata: { classId },
  });
  return archived;
}

export async function restoreClass(
  classId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<ClassRow> {
  // Correct tenant-check-on-restore from the start (the exact gap fixed
  // in School/Branch during Task 2.3, after being found missing there).
  const existing = await findClassById(classId);
  if (!existing) throw new CrossTenantClassAccessError();
  if (!callerIsSuperAdmin) {
    if (callerBranchId) {
      if (existing.branchId !== callerBranchId) throw new CrossTenantClassAccessError();
    } else if (existing.schoolId !== callerSchoolId) {
      throw new CrossTenantClassAccessError();
    }
  }

  const restored = await setClassArchived(classId, false, actorUserId);
  if (!restored) throw new CrossTenantClassAccessError();
  await recordAuthAuditEntry({
    action: "class_restored",
    actorUserId,
    schoolId: restored.schoolId,
    metadata: { classId },
  });
  return restored;
}
