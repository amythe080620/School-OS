import {
  findParentById,
  listParents as repoListParents,
  insertParent,
  updateParentRow,
  setParentArchived,
  setParentStatusRow,
  setParentPhoto,
  listRelationshipsForParent,
  findRelationship,
  insertRelationship,
  type ParentRow,
} from "../repositories/parent-repository";
import { findStudentById } from "../../student/repositories/student-repository";
import { recordAuthAuditEntry } from "../../auth/audit";
import type {
  CreateParentRequest,
  UpdateParentRequest,
  ListParentsQuery,
  AddStudentGuardianRelationshipRequest,
} from "@school-os/shared-validation";

/**
 * Parent Service (Task 2.9).
 *
 * Access model: School-scoped, same shape as Subject (Task 2.6) - Parent
 * is School-owned directly, not Branch-owned. A Branch-scoped caller's
 * visibility is a list FILTER derived through linked Students' branches
 * (not a tenant-match rejection), matching Branch Head's read-only grant.
 *
 * "Archived Parents cannot be assigned to new Students" -
 * addStudentGuardianRelationship refuses an archived Parent
 * (getAccessibleParentOrThrow rejects isDeleted rows). "Existing
 * relationship history must remain intact" - no relationship removal
 * function exists in this Service at all, by design.
 */

export class ParentCrossTenantAccessError extends Error {
  constructor() {
    super("You do not have access to this Parent.");
    this.name = "ParentCrossTenantAccessError";
  }
}
export class StudentNotFoundError extends Error {
  constructor() {
    super("The selected Student does not exist, or belongs to a different School.");
    this.name = "StudentNotFoundError";
  }
}
export class DuplicateRelationshipError extends Error {
  constructor() {
    super("This Parent is already linked to this Student.");
    this.name = "DuplicateRelationshipError";
  }
}

async function getAccessibleParentOrThrow(
  parentId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<ParentRow> {
  const row = await findParentById(parentId);
  if (!row || row.isDeleted) {
    throw new ParentCrossTenantAccessError();
  }
  if (!callerIsSuperAdmin && row.schoolId !== callerSchoolId) {
    throw new ParentCrossTenantAccessError();
  }
  return row;
}

export async function createParent(
  input: CreateParentRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<ParentRow> {
  if (!callerSchoolId) {
    throw new ParentCrossTenantAccessError();
  }
  void callerIsSuperAdmin;

  const newParent = await insertParent({
    ...input,
    schoolId: callerSchoolId,
    createdBy: actorUserId,
  });

  await recordAuthAuditEntry({
    action: "parent_created",
    actorUserId,
    schoolId: newParent.schoolId,
    metadata: { parentId: newParent.id, fullName: newParent.fullName },
  });

  return newParent;
}

export async function getParent(
  parentId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<ParentRow> {
  return getAccessibleParentOrThrow(parentId, callerSchoolId, callerIsSuperAdmin);
}

export async function listParentsForCaller(
  query: ListParentsQuery,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  if (callerIsSuperAdmin) {
    return repoListParents(query);
  }
  if (!callerSchoolId) return { rows: [], total: 0 };
  return repoListParents(query, callerSchoolId, callerBranchId ?? undefined);
}

export async function updateParent(
  parentId: string,
  patch: UpdateParentRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<ParentRow> {
  await getAccessibleParentOrThrow(parentId, callerSchoolId, callerIsSuperAdmin);

  const updated = await updateParentRow(parentId, patch, actorUserId);
  if (!updated) throw new ParentCrossTenantAccessError();

  await recordAuthAuditEntry({
    action: "parent_updated",
    actorUserId,
    schoolId: updated.schoolId,
    metadata: { parentId, fields: Object.keys(patch) },
  });

  return updated;
}

export async function setParentStatus(
  parentId: string,
  status: "active" | "inactive",
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<ParentRow> {
  await getAccessibleParentOrThrow(parentId, callerSchoolId, callerIsSuperAdmin);
  const updated = await setParentStatusRow(parentId, status, actorUserId);
  if (!updated) throw new ParentCrossTenantAccessError();
  await recordAuthAuditEntry({
    action: "parent_status_changed",
    actorUserId,
    schoolId: updated.schoolId,
    metadata: { parentId, status },
  });
  return updated;
}

export async function setParentPhotoReference(
  parentId: string,
  photoFileId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<void> {
  const row = await getAccessibleParentOrThrow(parentId, callerSchoolId, callerIsSuperAdmin);
  await setParentPhoto(parentId, photoFileId);
  await recordAuthAuditEntry({
    action: "parent_photo_updated",
    actorUserId,
    schoolId: row.schoolId,
    metadata: { parentId },
  });
}

export async function archiveParent(
  parentId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<ParentRow> {
  await getAccessibleParentOrThrow(parentId, callerSchoolId, callerIsSuperAdmin);
  const archived = await setParentArchived(parentId, true, actorUserId);
  if (!archived) throw new ParentCrossTenantAccessError();
  await recordAuthAuditEntry({
    action: "parent_archived",
    actorUserId,
    schoolId: archived.schoolId,
    metadata: { parentId },
  });
  return archived;
}

export async function restoreParent(
  parentId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<ParentRow> {
  const existing = await findParentById(parentId);
  if (!existing) throw new ParentCrossTenantAccessError();
  if (!callerIsSuperAdmin && existing.schoolId !== callerSchoolId) {
    throw new ParentCrossTenantAccessError();
  }

  const restored = await setParentArchived(parentId, false, actorUserId);
  if (!restored) throw new ParentCrossTenantAccessError();
  await recordAuthAuditEntry({
    action: "parent_restored",
    actorUserId,
    schoolId: restored.schoolId,
    metadata: { parentId },
  });
  return restored;
}

// --- Student-Guardian Relationship ("Student Mapping") ---

export async function getParentRelationships(
  parentId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
) {
  await getAccessibleParentOrThrow(parentId, callerSchoolId, callerIsSuperAdmin);
  return listRelationshipsForParent(parentId);
}

export async function addStudentGuardianRelationship(
  parentId: string,
  input: AddStudentGuardianRelationshipRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
) {
  const parentRow = await getAccessibleParentOrThrow(parentId, callerSchoolId, callerIsSuperAdmin);

  const studentRow = await findStudentById(input.studentId);
  if (!studentRow || studentRow.isDeleted || studentRow.schoolId !== parentRow.schoolId) {
    throw new StudentNotFoundError();
  }

  const existing = await findRelationship(parentId, input.studentId);
  if (existing) {
    throw new DuplicateRelationshipError();
  }

  const relationship = await insertRelationship({
    parentId,
    studentId: input.studentId,
    relationship: input.relationship,
    isEmergencyContact: input.isEmergencyContact,
    createdBy: actorUserId,
  });

  await recordAuthAuditEntry({
    action: "parent_student_relationship_added",
    actorUserId,
    schoolId: parentRow.schoolId,
    metadata: { parentId, studentId: input.studentId, relationship: input.relationship },
  });

  return relationship;
}
