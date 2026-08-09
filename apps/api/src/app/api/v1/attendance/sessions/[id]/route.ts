import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  getSessionWithRecords,
  AttendanceCrossTenantAccessError,
} from "../../../../../../modules/attendance/services/attendance-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

function idFromPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 1] ?? "";
}

export const GET = requirePermission("attendance:read", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const result = await getSessionWithRecords(
      id,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(result);
  } catch (err) {
    if (err instanceof AttendanceCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Attendance session not found.");
    }
    return apiInternalError(err);
  }
});
