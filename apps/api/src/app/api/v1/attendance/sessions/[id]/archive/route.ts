import { requirePermission } from "../../../../../../../modules/rbac/guards/require-permission";
import {
  archiveSession,
  AttendanceCrossTenantAccessError,
} from "../../../../../../../modules/attendance/services/attendance-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../../shared/response";

export const POST = requirePermission("attendance:delete", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const session = await archiveSession(
      id,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(session);
  } catch (err) {
    if (err instanceof AttendanceCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Attendance session not found.");
    }
    return apiInternalError(err);
  }
});
