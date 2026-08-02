import { eq } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";

/**
 * Permission Resolver (Task 1.8).
 *
 * Computes a user's EFFECTIVE permission set: the union of every
 * Permission attached to their Role(s), plus every Permission attached to
 * any Permission Group directly assigned to them
 * (schema/rbac.ts's "permission inheritance" - Role permissions UNION
 * assigned Permission Group permissions). This union is Task 1.8's
 * concrete implementation of the "Permission inheritance" and "Permission
 * groups" requirements.
 *
 * Returns a Set<string> of permission keys (e.g. "school:create") -
 * O(1) lookup for the Access Validator, rather than an array requiring
 * linear search on every check.
 */
export async function resolveEffectivePermissions(userId: string): Promise<Set<string>> {
  const db = getDatabaseClient();

  const rolePermissionRows = await db
    .select({ key: schema.permission.key })
    .from(schema.userRole)
    .innerJoin(schema.rolePermission, eq(schema.userRole.roleId, schema.rolePermission.roleId))
    .innerJoin(schema.permission, eq(schema.rolePermission.permissionId, schema.permission.id))
    .where(eq(schema.userRole.userId, userId));

  const groupPermissionRows = await db
    .select({ key: schema.permission.key })
    .from(schema.userPermissionGroup)
    .innerJoin(
      schema.permissionGroupPermission,
      eq(
        schema.userPermissionGroup.permissionGroupId,
        schema.permissionGroupPermission.permissionGroupId,
      ),
    )
    .innerJoin(
      schema.permission,
      eq(schema.permissionGroupPermission.permissionId, schema.permission.id),
    )
    .where(eq(schema.userPermissionGroup.userId, userId));

  const keys = new Set<string>();
  for (const row of rolePermissionRows) keys.add(row.key);
  for (const row of groupPermissionRows) keys.add(row.key);

  return keys;
}
