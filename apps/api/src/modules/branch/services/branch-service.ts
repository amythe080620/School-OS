import {
  findBranchById,
  findBranchByCode,
  listBranches as repoListBranches,
  insertBranch,
  updateBranchRow,
  setBranchArchived,
  setBranchStatusRow,
  setBranchLogo,
  type BranchRow,
} from "../repositories/branch-repository";
import { findSchoolById } from "../../school/repositories/school-repository";
import { recordAuthAuditEntry } from "../../auth/audit";
import type {
  CreateBranchRequest,
  UpdateBranchRequest,
  ListBranchesQuery,
} from "@school-os/shared-validation";

/**
 * Branch Service (Task 2.2).
 *
 * Three-tier access model (Task 2.2's explicit security requirement):
 * - Super Admin: any Branch.
 * - School-scoped caller (school_owner/school_administrator - identified
 *   by having a schoolId but NO branchId in their own user_account, per
 *   03_DATABASE_ARCHITECTURE.md Section 3.3's "Branch-level assignment
 *   where relevant" - only Branch-scoped roles like Branch Head get a
 *   branchId): any Branch within their own School.
 * - Branch-scoped caller (branch_head - HAS a branchId): only their own
 *   exact assigned Branch, never another Branch in the same School even
 *   though they'd pass the school-level check too - branchId presence is
 *   what narrows the scope from School-wide to Branch-only.
 */

export class SchoolNotFoundError extends Error {
  constructor() {
    super("The selected School does not exist.");
    this.name = "SchoolNotFoundError";
  }
}

export class BranchCodeTakenError extends Error {
  constructor(code: string) {
    super(`The code "${code}" is already in use within this School.`);
    this.name = "BranchCodeTakenError";
  }
}

export class CrossTenantBranchAccessError extends Error {
  constructor() {
    super("You do not have access to this Branch.");
    this.name = "CrossTenantBranchAccessError";
  }
}

async function getAccessibleBranchOrThrow(
  branchId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<BranchRow> {
  const branchRow = await findBranchById(branchId);
  if (!branchRow || branchRow.isDeleted) {
    throw new CrossTenantBranchAccessError();
  }
  if (callerIsSuperAdmin) return branchRow;

  if (callerBranchId) {
    if (branchRow.id === callerBranchId) return branchRow;
    throw new CrossTenantBranchAccessError();
  }

  if (branchRow.schoolId === callerSchoolId) return branchRow;
  throw new CrossTenantBranchAccessError();
}

export async function createBranch(
  input: CreateBranchRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<BranchRow> {
  if (!callerIsSuperAdmin && input.schoolId !== callerSchoolId) {
    throw new CrossTenantBranchAccessError();
  }

  const school = await findSchoolById(input.schoolId);
  if (!school || school.isDeleted) {
    throw new SchoolNotFoundError();
  }

  const existing = await findBranchByCode(input.schoolId, input.code);
  if (existing) {
    throw new BranchCodeTakenError(input.code);
  }

  const branch = await insertBranch({ ...input, createdBy: actorUserId });

  await recordAuthAuditEntry({
    action: "branch_created",
    actorUserId,
    schoolId: branch.schoolId,
    metadata: { branchId: branch.id, name: branch.name, code: branch.code },
  });

  return branch;
}

export async function getBranch(
  branchId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<BranchRow> {
  return getAccessibleBranchOrThrow(branchId, callerSchoolId, callerBranchId, callerIsSuperAdmin);
}

export async function listBranchesForCaller(
  query: ListBranchesQuery,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  if (callerIsSuperAdmin) {
    return repoListBranches(query);
  }
  if (callerBranchId) {
    const branchRow = await findBranchById(callerBranchId);
    return branchRow && !branchRow.isDeleted
      ? { rows: [branchRow], total: 1 }
      : { rows: [], total: 0 };
  }
  if (!callerSchoolId) return { rows: [], total: 0 };
  return repoListBranches(query, callerSchoolId);
}

export async function updateBranch(
  branchId: string,
  patch: UpdateBranchRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<BranchRow> {
  const branchRow = await getAccessibleBranchOrThrow(
    branchId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );

  if (patch.code) {
    const existing = await findBranchByCode(branchRow.schoolId, patch.code);
    if (existing && existing.id !== branchId) {
      throw new BranchCodeTakenError(patch.code);
    }
  }

  const updated = await updateBranchRow(branchId, patch, actorUserId);
  if (!updated) throw new CrossTenantBranchAccessError();

  await recordAuthAuditEntry({
    action: "branch_updated",
    actorUserId,
    schoolId: updated.schoolId,
    metadata: { branchId, fields: Object.keys(patch) },
  });

  return updated;
}

/**
 * SECURITY FIX (found during Task 2.3): archive/restore previously called
 * the repository directly with no tenant-match check. Unlike School, this
 * WAS actively exploitable for Branch: branch:delete is granted to
 * school_owner/school_administrator (Task 2.2's seed), not Super-Admin-
 * only, so a School A Administrator could previously archive or restore a
 * Branch belonging to School B by ID alone.
 */
export async function archiveBranch(
  branchId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<BranchRow> {
  await getAccessibleBranchOrThrow(branchId, callerSchoolId, callerBranchId, callerIsSuperAdmin);
  const branch = await setBranchArchived(branchId, true, actorUserId);
  if (!branch) throw new CrossTenantBranchAccessError();
  await recordAuthAuditEntry({
    action: "branch_archived",
    actorUserId,
    schoolId: branch.schoolId,
    metadata: { branchId },
  });
  return branch;
}

export async function restoreBranch(
  branchId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<BranchRow> {
  // getAccessibleBranchOrThrow rejects soft-deleted rows by design; restore
  // is the legitimate exception, so tenant ownership is checked directly.
  const existing = await findBranchById(branchId);
  if (!existing) throw new CrossTenantBranchAccessError();
  if (!callerIsSuperAdmin) {
    if (callerBranchId) {
      if (existing.id !== callerBranchId) throw new CrossTenantBranchAccessError();
    } else if (existing.schoolId !== callerSchoolId) {
      throw new CrossTenantBranchAccessError();
    }
  }
  const branch = await setBranchArchived(branchId, false, actorUserId);
  if (!branch) throw new CrossTenantBranchAccessError();
  await recordAuthAuditEntry({
    action: "branch_restored",
    actorUserId,
    schoolId: branch.schoolId,
    metadata: { branchId },
  });
  return branch;
}

export async function setBranchStatus(
  branchId: string,
  status: "active" | "inactive",
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<BranchRow> {
  await getAccessibleBranchOrThrow(branchId, callerSchoolId, callerBranchId, callerIsSuperAdmin);
  const branch = await setBranchStatusRow(branchId, status, actorUserId);
  if (!branch) throw new CrossTenantBranchAccessError();
  await recordAuthAuditEntry({
    action: "branch_status_changed",
    actorUserId,
    schoolId: branch.schoolId,
    metadata: { branchId, status },
  });
  return branch;
}

export async function setBranchLogoReference(
  branchId: string,
  logoFileId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<void> {
  const branch = await getAccessibleBranchOrThrow(
    branchId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );
  await setBranchLogo(branchId, logoFileId);
  await recordAuthAuditEntry({
    action: "branch_logo_updated",
    actorUserId,
    schoolId: branch.schoolId,
    metadata: { branchId },
  });
}
