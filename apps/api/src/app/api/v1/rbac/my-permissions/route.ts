import { requireAuth } from "../../../../../modules/auth/guards/require-auth";
import { resolveEffectivePermissions } from "../../../../../modules/rbac/resolvers/permission-resolver";
import { resolveUserRoles } from "../../../../../modules/rbac/resolvers/role-resolver";
import { apiSuccess } from "../../../../../shared/response";

/**
 * GET /v1/rbac/my-permissions — protected (requireAuth, Task 1.7).
 *
 * Returns the caller's own effective permission set and assigned Role
 * names - never another user's (requireAuth's guarantee). This is what
 * the frontend's Permission Wrapper / Dynamic Menu components
 * (packages/api-client/src/permission-provider.tsx) actually query - a
 * client never receives another user's permission data, and a client
 * never has to independently re-derive the Role->Permission union logic
 * that resolveEffectivePermissions already owns server-side.
 */
export const GET = requireAuth(async (context) => {
  const [permissions, roles] = await Promise.all([
    resolveEffectivePermissions(context.userId),
    resolveUserRoles(context.userId),
  ]);

  return apiSuccess({
    permissions: Array.from(permissions),
    roles: roles.map((r) => r.name),
    isSuperAdmin: context.isSuperAdmin,
  });
});
