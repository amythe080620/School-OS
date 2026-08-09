import { requirePermission } from "../../../../../../../modules/rbac/guards/require-permission";
import {
  getStudentAttendanceHistory,
  AttendanceCrossTenantAccessError,
} from "../../../../../../../modules/attendance/services/attendance-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../../shared/response";

function idFromHistoryPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 2] ?? "";
}

export const GET = requirePermission("attendance:read", async (context, request) => {
  try {
    const studentId = idFromHistoryPath(request.nextUrl.pathname);
    const fromDate = request.nextUrl.searchParams.get("fromDate") ?? undefined;
    const toDate = request.nextUrl.searchParams.get("toDate") ?? undefined;
    const history = await getStudentAttendanceHistory(
      studentId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
      fromDate,
      toDate,
    );
    return apiSuccess(history);
  } catch (err) {
    if (err instanceof AttendanceCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Student not found.");
    }
    return apiInternalError(err);
  }
});
