import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  activateAcademicSession,
  CrossTenantSessionAccessError,
  SessionClosedError,
} from "../../../../../../modules/academic-session/services/academic-session-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

export const POST = requirePermission("academic_session:update", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const session = await activateAcademicSession(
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
    if (err instanceof SessionClosedError) {
      return apiError("VALIDATION_FAILED", err.message);
    }
    return apiInternalError(err);
  }
});
