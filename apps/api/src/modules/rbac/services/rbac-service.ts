import { eq, and } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";
import { recordAuthAuditEntry } from "../../auth/audit";

/**
 * RBAC Service (Task 1.8) — Role Management Service + Permission
 * Management Service combined, since both operate on the same small set
 * of junction tables (user_role, user_permission_group) and share the
 * same tenant-scoping/audit discipline; splitting them into two files
 * would duplicate that discipline for no reuse benefit
 * (11_CODING_STANDARDS.md Section 6, YAGNI).
 *
 * Every mutation here writes an audit_log_entry (09_SECURITY_GUIDE.md
 * Section 21 extended to RBAC changes specifically, since a Role/Permission
 * change is exactly the kind of event 06_DEVELOPMENT_RULES.md Section 24
 * requires audited) and is scoped to actorSchoolId - a caller can only
 * assign Roles/Permission Groups to users within their OWN School
 * (Task 1.8's "Cross-tenant protection"), enforced here at the Service
 * layer as defense-in-depth alongside RLS (03_DATABASE_ARCHITECTURE.md
 * Section 5.1: application-layer scoping is written as if RLS did not
 * exist).
 */

export class CrossTenantAssignmentError extends Error {
  constructor() {
    super("Cannot assign a Role or Permission Group to a user outside your own School.");
    this.name = "CrossTenantAssignmentError";
  }
}

async function assertSameTenant(
  actorSchoolId: string | null,
  actorIsSuperAdmin: boolean,
  targetUserId: string,
): Promise<string | null> {
  const db = getDatabaseClient();
  const [target] = await db
    .select({ schoolId: schema.userAccount.schoolId })
    .from(schema.userAccount)
    .where(eq(schema.userAccount.id, targetUserId))
    .limit(1);

  if (!target) {
    throw new Error("Target user not found.");
  }

  if (!actorIsSuperAdmin && target.schoolId !== actorSchoolId) {
    throw new CrossTenantAssignmentError();
  }

  return target.schoolId;
}

export async function assignRole(params: {
  actorUserId: string;
  actorSchoolId: string | null;
  actorIsSuperAdmin: boolean;
  targetUserId: string;
  roleId: string;
}): Promise<void> {
  const targetSchoolId = await assertSameTenant(
    params.actorSchoolId,
    params.actorIsSuperAdmin,
    params.targetUserId,
  );

  const db = getDatabaseClient();
  await db
    .insert(schema.userRole)
    .values({
      userId: params.targetUserId,
      roleId: params.roleId,
      schoolId: targetSchoolId,
      createdBy: params.actorUserId,
    })
    .onConflictDoNothing({ target: [schema.userRole.userId, schema.userRole.roleId] });

  await recordAuthAuditEntry({
    action: "role_assigned",
    actorUserId: params.actorUserId,
    schoolId: targetSchoolId,
    metadata: { targetUserId: params.targetUserId, roleId: params.roleId },
  });
}

export async function revokeRole(params: {
  actorUserId: string;
  actorSchoolId: string | null;
  actorIsSuperAdmin: boolean;
  targetUserId: string;
  roleId: string;
}): Promise<void> {
  const targetSchoolId = await assertSameTenant(
    params.actorSchoolId,
    params.actorIsSuperAdmin,
    params.targetUserId,
  );

  const db = getDatabaseClient();
  await db
    .delete(schema.userRole)
    .where(
      and(
        eq(schema.userRole.userId, params.targetUserId),
        eq(schema.userRole.roleId, params.roleId),
      ),
    );

  await recordAuthAuditEntry({
    action: "role_revoked",
    actorUserId: params.actorUserId,
    schoolId: targetSchoolId,
    metadata: { targetUserId: params.targetUserId, roleId: params.roleId },
  });
}

export async function assignPermissionGroup(params: {
  actorUserId: string;
  actorSchoolId: string | null;
  actorIsSuperAdmin: boolean;
  targetUserId: string;
  permissionGroupId: string;
}): Promise<void> {
  const targetSchoolId = await assertSameTenant(
    params.actorSchoolId,
    params.actorIsSuperAdmin,
    params.targetUserId,
  );

  const db = getDatabaseClient();
  await db
    .insert(schema.userPermissionGroup)
    .values({
      userId: params.targetUserId,
      permissionGroupId: params.permissionGroupId,
      schoolId: targetSchoolId,
      createdBy: params.actorUserId,
    })
    .onConflictDoNothing({
      target: [schema.userPermissionGroup.userId, schema.userPermissionGroup.permissionGroupId],
    });

  await recordAuthAuditEntry({
    action: "permission_group_assigned",
    actorUserId: params.actorUserId,
    schoolId: targetSchoolId,
    metadata: { targetUserId: params.targetUserId, permissionGroupId: params.permissionGroupId },
  });
}

export async function revokePermissionGroup(params: {
  actorUserId: string;
  actorSchoolId: string | null;
  actorIsSuperAdmin: boolean;
  targetUserId: string;
  permissionGroupId: string;
}): Promise<void> {
  const targetSchoolId = await assertSameTenant(
    params.actorSchoolId,
    params.actorIsSuperAdmin,
    params.targetUserId,
  );

  const db = getDatabaseClient();
  await db
    .delete(schema.userPermissionGroup)
    .where(
      and(
        eq(schema.userPermissionGroup.userId, params.targetUserId),
        eq(schema.userPermissionGroup.permissionGroupId, params.permissionGroupId),
      ),
    );

  await recordAuthAuditEntry({
    action: "permission_group_revoked",
    actorUserId: params.actorUserId,
    schoolId: targetSchoolId,
    metadata: { targetUserId: params.targetUserId, permissionGroupId: params.permissionGroupId },
  });
}
