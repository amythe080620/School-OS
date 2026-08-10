import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  restoreAnnouncement,
  AnnouncementCrossTenantAccessError,
} from "../../../../../../modules/announcement/services/announcement-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

export const POST = requirePermission("announcement:delete", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const row = await restoreAnnouncement(
      id,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(row);
  } catch (err) {
    if (err instanceof AnnouncementCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Announcement not found.");
    }
    return apiInternalError(err);
  }
});
