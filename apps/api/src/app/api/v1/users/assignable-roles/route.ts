import { requireAuth } from "../../../../../modules/auth/guards/require-auth";
import { getAssignableRoles } from "../../../../../modules/user/services/user-service";
import { apiSuccess, apiInternalError } from "../../../../../shared/response";

/** GET /v1/users/assignable-roles — the roles the caller is permitted to grant, per Task 2.10's escalation-prevention rules. */
export const GET = requireAuth(async (context) => {
  try {
    const roles = await getAssignableRoles(context.isSuperAdmin, context.userId);
    return apiSuccess(roles);
  } catch (err) {
    return apiInternalError(err);
  }
});
