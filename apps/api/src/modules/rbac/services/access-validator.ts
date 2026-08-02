import { resolveEffectivePermissions } from "../resolvers/permission-resolver";

/**
 * Access Validator (Task 1.8).
 *
 * The pure decision function: given a userId and a required permission
 * key, does this user have it? Deliberately separated from
 * requirePermission (guards/require-permission.ts) so it's independently
 * unit-testable without constructing a fake HTTP request
 * (10_TESTING_GUIDE.md Section 4's Unit Testing Standards).
 *
 * Cross-tenant/resource-ownership checks (Task 1.8 "Cross-tenant
 * protection") are NOT this function's job - having a permission key
 * (e.g. "branch:update") says nothing about WHICH Branch; the caller
 * (a future Route Handler once Branch Management is built, per
 * 07_PHASE_DEVELOPMENT_PLAN.md Phase 1) must additionally verify the
 * specific target resource's school_id matches the caller's own
 * (02_SYSTEM_ARCHITECTURE.md Section 8 step 3, "Tenant-match check") -
 * this function only proves step 2 ("Permission check"), composed with
 * require-permission.ts's guard, which already proves step 1 (via
 * requireAuth's Role/tenant resolution from Task 1.7).
 */
export async function userHasPermission(
  userId: string,
  requiredPermission: string,
): Promise<boolean> {
  const permissions = await resolveEffectivePermissions(userId);
  return permissions.has(requiredPermission);
}

/** Convenience for "any of these" checks (e.g. a screen usable by either branch:read or school:read holders). */
export async function userHasAnyPermission(
  userId: string,
  requiredPermissions: string[],
): Promise<boolean> {
  const permissions = await resolveEffectivePermissions(userId);
  return requiredPermissions.some((p) => permissions.has(p));
}
