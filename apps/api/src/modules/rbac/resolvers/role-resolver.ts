import { eq } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";

/**
 * Role Resolver (Task 1.8).
 *
 * Resolves the Role(s) assigned to a user via user_role
 * (03_DATABASE_ARCHITECTURE.md Section 3.3's "User-Role Assignment").
 * Distinct from the Tenant Resolver (Task 1.7, resolves School/Branch) -
 * this resolves WHO they are in RBAC terms, not WHERE they belong.
 *
 * A user may hold more than one Role in principle (user_role has no
 * uniqueness constraint preventing multiple rows per user), though every
 * Role seeded so far (platform-roles.ts) is assigned singly in practice -
 * this resolver returns all assigned Roles rather than assuming exactly
 * one, so the Permission Resolver's union-of-permissions logic is correct
 * regardless.
 */

export interface ResolvedRole {
  id: string;
  name: string;
}

export async function resolveUserRoles(userId: string): Promise<ResolvedRole[]> {
  const db = getDatabaseClient();

  const rows = await db
    .select({ id: schema.role.id, name: schema.role.name })
    .from(schema.userRole)
    .innerJoin(schema.role, eq(schema.userRole.roleId, schema.role.id))
    .where(eq(schema.userRole.userId, userId));

  return rows;
}
