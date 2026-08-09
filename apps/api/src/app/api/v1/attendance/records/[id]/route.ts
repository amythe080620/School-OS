import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import { updateAttendanceEntrySchema } from "@school-os/shared-validation";
import {
  updateAttendanceRecord,
  AttendanceCrossTenantAccessError,
} from "../../../../../../modules/attendance/services/attendance-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

function idFromPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 1] ?? "";
}

export const PATCH = requirePermission("attendance:update", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = updateAttendanceEntrySchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid attendance entry data.");
    }
    const updated = await updateAttendanceRecord(
      id,
      parsed.data,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(updated);
  } catch (err) {
    if (err instanceof AttendanceCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Attendance record not found.");
    }
    return apiInternalError(err);
  }
});
