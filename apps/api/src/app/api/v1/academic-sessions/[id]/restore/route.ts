import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  restoreAcademicSession,
  CrossTenantSessionAccessError,
} from "../../../../../../modules/academic-session/services/academic-session-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

export const POST = requirePermission("academic_session:delete", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const session = await restoreAcademicSession(
      id,
      context.userId,
      context.schoolId,
      context.isSuperAdmin,
    );
    return apiSuccess(session);
  } catch (err) {
    if (err instanceof CrossTenantSessionAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Academic Session not found.");
    }
    return apiInternalError(err);
  }
});
