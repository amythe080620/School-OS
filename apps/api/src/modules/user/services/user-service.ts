import { getAdminClient } from "@school-os/database";
import {
  findUserById,
  findUserByEmail,
  listUsers as repoListUsers,
  updateUserRow,
  setUserArchived,
  insertUserAccount,
  listRolesForUser,
  findRoleByName,
  listAllRoles,
  type UserRow,
  type ListUsersQuery,
} from "../repositories/user-repository";
import { findBranchById } from "../../branch/repositories/branch-repository";
import {
  assignRole as rbacAssignRole,
  revokeRole as rbacRevokeRole,
} from "../../rbac/services/rbac-service";
import { recordAuthAuditEntry } from "../../auth/audit";

/**
 * User Service (Task 2.10, MVP).
 *
 * Reuses existing infrastructure throughout, does not duplicate it:
 * - Auth identity creation goes through the real Supabase Auth Admin API
 *   (getAdminClient().auth.admin.inviteUserByEmail) - "Do NOT create a
 *   second authentication system," "Do NOT store passwords."
 * - Role assignment/revocation delegates to rbac-service.ts's existing
 *   assignRole/revokeRole (Task 1.8), which already handle cross-tenant
 *   protection and audit logging - this Service adds ONE new policy
 *   layer on top (role-rank escalation prevention).
 * - Activate/Deactivate reuses the existing isDeleted column (already
 *   wired into auth/resolvers/tenant-resolver.ts's tenant resolution -
 *   verified, not assumed, before building this).
 *
 * Access model: School-scoped (School Owner/Administrator manage their
 * School; Branch Head has read-only visibility per the existing user:read
 * grant from Task 1.8's seed - unchanged by this task).
 *
 * Privilege escalation prevention (Task 2.10's explicit requirement, not
 * present in Task 1.8's primitives): a rank is assigned to each of the 8
 * fixed roles; a non-Super-Admin actor may only assign roles ranked
 * STRICTLY below their own highest-ranked role, and can never modify
 * their own account's roles at all.
 */

const ROLE_RANK: Record<string, number> = {
  super_admin: 0,
  school_owner: 1,
  school_administrator: 2,
  branch_head: 3,
  teacher: 4,
  non_teaching_staff: 4,
  student: 5,
  parent: 5,
};

export class UserCrossTenantAccessError extends Error {
  constructor() {
    super("You do not have access to this User.");
    this.name = "UserCrossTenantAccessError";
  }
}
export class EmailTakenError extends Error {
  constructor(email: string) {
    super(`A user with the email "${email}" already exists.`);
    this.name = "EmailTakenError";
  }
}
export class BranchNotFoundError extends Error {
  constructor() {
    super("The selected Branch does not exist, or belongs to a different School.");
    this.name = "BranchNotFoundError";
  }
}
export class InviteFailedError extends Error {
  constructor(message: string) {
    super(`Could not send invitation: ${message}`);
    this.name = "InviteFailedError";
  }
}
export class RoleNotFoundError extends Error {
  constructor() {
    super("The selected role does not exist.");
    this.name = "RoleNotFoundError";
  }
}
export class SelfRoleModificationError extends Error {
  constructor() {
    super("You cannot change your own role assignments.");
    this.name = "SelfRoleModificationError";
  }
}
export class PrivilegeEscalationError extends Error {
  constructor() {
    super("You cannot assign a role equal to or higher than your own.");
    this.name = "PrivilegeEscalationError";
  }
}

async function getAccessibleUserOrThrow(
  targetUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<UserRow> {
  const row = await findUserById(targetUserId);
  if (!row || row.isDeleted) {
    throw new UserCrossTenantAccessError();
  }
  if (!callerIsSuperAdmin && row.schoolId !== callerSchoolId) {
    throw new UserCrossTenantAccessError();
  }
  return row;
}

async function getActorRank(actorUserId: string, actorIsSuperAdmin: boolean): Promise<number> {
  if (actorIsSuperAdmin) return ROLE_RANK.super_admin ?? 0;
  const roles = await listRolesForUser(actorUserId);
  if (roles.length === 0) return Number.POSITIVE_INFINITY;
  return Math.min(...roles.map((r) => ROLE_RANK[r.roleName] ?? Number.POSITIVE_INFINITY));
}

export async function inviteUser(
  input: { email: string; fullName: string; branchId?: string | undefined },
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<UserRow> {
  if (!callerSchoolId && !callerIsSuperAdmin) {
    throw new UserCrossTenantAccessError();
  }

  const existing = await findUserByEmail(input.email);
  if (existing) {
    throw new EmailTakenError(input.email);
  }

  let branchId: string | null = null;
  if (input.branchId) {
    const branch = await findBranchById(input.branchId);
    if (
      !branch ||
      branch.isDeleted ||
      (!callerIsSuperAdmin && branch.schoolId !== callerSchoolId)
    ) {
      throw new BranchNotFoundError();
    }
    branchId = branch.id;
  }

  const admin = getAdminClient();
  const { data, error } = await admin.auth.admin.inviteUserByEmail(input.email);
  if (error || !data.user) {
    throw new InviteFailedError(error?.message ?? "Unknown error from the Auth provider.");
  }

  const newUser = await insertUserAccount({
    id: data.user.id,
    schoolId: callerIsSuperAdmin ? null : callerSchoolId,
    branchId,
    email: input.email,
    fullName: input.fullName,
    isSuperAdmin: false,
    createdBy: actorUserId,
  });

  await recordAuthAuditEntry({
    action: "user_invited",
    actorUserId,
    schoolId: newUser.schoolId,
    metadata: { targetUserId: newUser.id, email: newUser.email },
  });

  return newUser;
}

export async function getUser(
  targetUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<UserRow> {
  return getAccessibleUserOrThrow(targetUserId, callerSchoolId, callerIsSuperAdmin);
}

export async function listUsersForCaller(
  query: ListUsersQuery,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  if (callerIsSuperAdmin) {
    return repoListUsers(query);
  }
  if (!callerSchoolId) return { rows: [], total: 0 };
  return repoListUsers(query, callerSchoolId, callerBranchId ?? undefined);
}

export async function updateUser(
  targetUserId: string,
  patch: { fullName?: string | undefined; branchId?: string | null | undefined },
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<UserRow> {
  const row = await getAccessibleUserOrThrow(targetUserId, callerSchoolId, callerIsSuperAdmin);

  if (patch.branchId) {
    const branch = await findBranchById(patch.branchId);
    if (!branch || branch.isDeleted || branch.schoolId !== row.schoolId) {
      throw new BranchNotFoundError();
    }
  }

  const updated = await updateUserRow(targetUserId, patch, actorUserId);
  if (!updated) throw new UserCrossTenantAccessError();

  await recordAuthAuditEntry({
    action: "user_updated",
    actorUserId,
    schoolId: updated.schoolId,
    metadata: { targetUserId, fields: Object.keys(patch) },
  });

  return updated;
}

export async function deactivateUser(
  targetUserId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<UserRow> {
  if (targetUserId === actorUserId) {
    throw new SelfRoleModificationError();
  }
  await getAccessibleUserOrThrow(targetUserId, callerSchoolId, callerIsSuperAdmin);
  const updated = await setUserArchived(targetUserId, true, actorUserId);
  if (!updated) throw new UserCrossTenantAccessError();
  await recordAuthAuditEntry({
    action: "user_deactivated",
    actorUserId,
    schoolId: updated.schoolId,
    metadata: { targetUserId },
  });
  return updated;
}

export async function activateUser(
  targetUserId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<UserRow> {
  const existing = await findUserById(targetUserId);
  if (!existing) throw new UserCrossTenantAccessError();
  if (!callerIsSuperAdmin && existing.schoolId !== callerSchoolId) {
    throw new UserCrossTenantAccessError();
  }
  const updated = await setUserArchived(targetUserId, false, actorUserId);
  if (!updated) throw new UserCrossTenantAccessError();
  await recordAuthAuditEntry({
    action: "user_activated",
    actorUserId,
    schoolId: updated.schoolId,
    metadata: { targetUserId },
  });
  return updated;
}

// --- Role assignment (wraps rbac-service.ts's existing primitives) ---

export async function getUserRoles(
  targetUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
) {
  await getAccessibleUserOrThrow(targetUserId, callerSchoolId, callerIsSuperAdmin);
  return listRolesForUser(targetUserId);
}

export async function getAssignableRoles(callerIsSuperAdmin: boolean, actorUserId: string) {
  const allRoles = await listAllRoles();
  if (callerIsSuperAdmin) {
    // Matches assignRoleToUser's actual enforcement below: the rank check
    // is skipped entirely for a Super Admin caller, so every role
    // (including super_admin itself) is genuinely assignable - the list
    // must not hide an option the backend would actually allow.
    return allRoles;
  }
  const actorRank = await getActorRank(actorUserId, callerIsSuperAdmin);
  return allRoles.filter((r) => (ROLE_RANK[r.name] ?? Number.POSITIVE_INFINITY) > actorRank);
}

export async function assignRoleToUser(
  targetUserId: string,
  roleName: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<void> {
  if (targetUserId === actorUserId) {
    throw new SelfRoleModificationError();
  }

  await getAccessibleUserOrThrow(targetUserId, callerSchoolId, callerIsSuperAdmin);

  const targetRole = await findRoleByName(roleName);
  if (!targetRole) throw new RoleNotFoundError();

  if (!callerIsSuperAdmin) {
    const actorRank = await getActorRank(actorUserId, callerIsSuperAdmin);
    const targetRank = ROLE_RANK[roleName] ?? Number.POSITIVE_INFINITY;
    if (targetRank <= actorRank) {
      throw new PrivilegeEscalationError();
    }
  }

  await rbacAssignRole({
    actorUserId,
    actorSchoolId: callerSchoolId,
    actorIsSuperAdmin: callerIsSuperAdmin,
    targetUserId,
    roleId: targetRole.id,
  });
}

export async function revokeRoleFromUser(
  targetUserId: string,
  roleName: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<void> {
  if (targetUserId === actorUserId) {
    throw new SelfRoleModificationError();
  }

  await getAccessibleUserOrThrow(targetUserId, callerSchoolId, callerIsSuperAdmin);

  const targetRole = await findRoleByName(roleName);
  if (!targetRole) throw new RoleNotFoundError();

  await rbacRevokeRole({
    actorUserId,
    actorSchoolId: callerSchoolId,
    actorIsSuperAdmin: callerIsSuperAdmin,
    targetUserId,
    roleId: targetRole.id,
  });
}
