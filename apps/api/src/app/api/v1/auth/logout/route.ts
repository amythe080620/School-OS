import { requireAuth } from "../../../../../modules/auth/guards/require-auth";
import { logout } from "../../../../../modules/auth/services/auth-service";
import { apiSuccess, apiInternalError } from "../../../../../shared/response";

/**
 * POST /v1/auth/logout — protected (requireAuth).
 */
export const POST = requireAuth(async (context) => {
  try {
    await logout(context.userId);
    return apiSuccess({ loggedOut: true });
  } catch (err) {
    return apiInternalError(err);
  }
});
