import {
  findSectionById,
  findSectionByCode,
  listSections as repoListSections,
  insertSection,
  updateSectionRow,
  setSectionArchived,
  setSectionStatusRow,
  type SectionRow,
} from "../repositories/section-repository";
import { findClassById } from "../../class/repositories/class-repository";
import { recordAuthAuditEntry } from "../../auth/audit";
import type {
  CreateSectionRequest,
  UpdateSectionRequest,
  ListSectionsQuery,
} from "@school-os/shared-validation";

/**
 * Section Service (Task 2.5). Reuses Class's exact 3-tier access model -
 * Section is Branch-scoped, identical ownership shape. Branch/Academic
 * Session are derived from the parent Class at creation - Section only
 * needs to verify the Class exists and is accessible to the caller.
 */

export class ClassNotFoundError extends Error {
  constructor() {
    super("The selected Class does not exist.");
    this.name = "ClassNotFoundError";
  }
}

export class SectionCodeTakenError extends Error {
  constructor(code: string) {
    super(`The code "${code}" is already in use within this Class and Academic Session.`);
    this.name = "SectionCodeTakenError";
  }
}

export class CrossTenantSectionAccessError extends Error {
  constructor() {
    super("You do not have access to this Section.");
    this.name = "CrossTenantSectionAccessError";
  }
}

async function getAccessibleSectionOrThrow(
  sectionId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<SectionRow> {
  const row = await findSectionById(sectionId);
  if (!row || row.isDeleted) {
    throw new CrossTenantSectionAccessError();
  }
  if (callerIsSuperAdmin) return row;

  if (callerBranchId) {
    if (row.branchId === callerBranchId) return row;
    throw new CrossTenantSectionAccessError();
  }

  if (row.schoolId === callerSchoolId) return row;
  throw new CrossTenantSectionAccessError();
}

export async function createSection(
  input: CreateSectionRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<SectionRow> {
  const parentClass = await findClassById(input.classId);
  if (!parentClass || parentClass.isDeleted) {
    throw new ClassNotFoundError();
  }

  if (!callerIsSuperAdmin) {
    if (callerBranchId) {
      if (parentClass.branchId !== callerBranchId) throw new CrossTenantSectionAccessError();
    } else if (parentClass.schoolId !== callerSchoolId) {
      throw new CrossTenantSectionAccessError();
    }
  }

  const existing = await findSectionByCode(
    input.classId,
    parentClass.academicSessionId,
    input.code,
  );
  if (existing) {
    throw new SectionCodeTakenError(input.code);
  }

  const newSection = await insertSection({
    schoolId: parentClass.schoolId,
    branchId: parentClass.branchId,
    academicSessionId: parentClass.academicSessionId,
    classId: input.classId,
    name: input.name,
    code: input.code,
    displayOrder: input.displayOrder,
    capacity: input.capacity,
    createdBy: actorUserId,
  });

  await recordAuthAuditEntry({
    action: "section_created",
    actorUserId,
    schoolId: newSection.schoolId,
    metadata: { sectionId: newSection.id, name: newSection.name, code: newSection.code },
  });

  return newSection;
}

export async function getSection(
  sectionId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<SectionRow> {
  return getAccessibleSectionOrThrow(sectionId, callerSchoolId, callerBranchId, callerIsSuperAdmin);
}

export async function listSectionsForCaller(
  query: ListSectionsQuery,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  if (callerIsSuperAdmin) {
    return repoListSections(query);
  }
  if (callerBranchId) {
    return repoListSections(query, undefined, callerBranchId);
  }
  if (!callerSchoolId) return { rows: [], total: 0 };
  return repoListSections(query, callerSchoolId);
}

export async function updateSection(
  sectionId: string,
  patch: UpdateSectionRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<SectionRow> {
  const row = await getAccessibleSectionOrThrow(
    sectionId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );

  if (patch.code) {
    const existing = await findSectionByCode(row.classId, row.academicSessionId, patch.code);
    if (existing && existing.id !== sectionId) {
      throw new SectionCodeTakenError(patch.code);
    }
  }

  const updated = await updateSectionRow(sectionId, patch, actorUserId);
  if (!updated) throw new CrossTenantSectionAccessError();

  await recordAuthAuditEntry({
    action: "section_updated",
    actorUserId,
    schoolId: updated.schoolId,
    metadata: { sectionId, fields: Object.keys(patch) },
  });

  return updated;
}

export async function setSectionStatus(
  sectionId: string,
  status: "active" | "inactive",
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<SectionRow> {
  await getAccessibleSectionOrThrow(sectionId, callerSchoolId, callerBranchId, callerIsSuperAdmin);
  const updated = await setSectionStatusRow(sectionId, status, actorUserId);
  if (!updated) throw new CrossTenantSectionAccessError();
  await recordAuthAuditEntry({
    action: "section_status_changed",
    actorUserId,
    schoolId: updated.schoolId,
    metadata: { sectionId, status },
  });
  return updated;
}

/**
 * Archive — soft delete only (Task 2.5). "Archived Sections cannot
 * receive new Student Admissions" has no enforcement point yet (Admission
 * is out of scope for this task) - same documented precondition pattern
 * as Task 2.4's equivalent Class rule, deferred to that future task.
 */
export async function archiveSection(
  sectionId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<SectionRow> {
  await getAccessibleSectionOrThrow(sectionId, callerSchoolId, callerBranchId, callerIsSuperAdmin);
  const archived = await setSectionArchived(sectionId, true, actorUserId);
  if (!archived) throw new CrossTenantSectionAccessError();
  await recordAuthAuditEntry({
    action: "section_archived",
    actorUserId,
    schoolId: archived.schoolId,
    metadata: { sectionId },
  });
  return archived;
}

export async function restoreSection(
  sectionId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<SectionRow> {
  const existing = await findSectionById(sectionId);
  if (!existing) throw new CrossTenantSectionAccessError();
  if (!callerIsSuperAdmin) {
    if (callerBranchId) {
      if (existing.branchId !== callerBranchId) throw new CrossTenantSectionAccessError();
    } else if (existing.schoolId !== callerSchoolId) {
      throw new CrossTenantSectionAccessError();
    }
  }

  const restored = await setSectionArchived(sectionId, false, actorUserId);
  if (!restored) throw new CrossTenantSectionAccessError();
  await recordAuthAuditEntry({
    action: "section_restored",
    actorUserId,
    schoolId: restored.schoolId,
    metadata: { sectionId },
  });
  return restored;
}
