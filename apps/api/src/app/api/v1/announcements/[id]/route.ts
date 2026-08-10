import { requirePermission } from "../../../../../modules/rbac/guards/require-permission";
import { updateAnnouncementSchema } from "@school-os/shared-validation";
import {
  getAnnouncement,
  updateAnnouncement,
  AnnouncementCrossTenantAccessError,
} from "../../../../../modules/announcement/services/announcement-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

function idFromPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 1] ?? "";
}

export const GET = requirePermission("announcement:read", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const row = await getAnnouncement(id, context.schoolId, context.branchId, context.isSuperAdmin);
    return apiSuccess(row);
  } catch (err) {
    if (err instanceof AnnouncementCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Announcement not found.");
    }
    return apiInternalError(err);
  }
});

export const PATCH = requirePermission("announcement:update", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = updateAnnouncementSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid announcement data.");
    }
    const updated = await updateAnnouncement(
      id,
      parsed.data,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(updated);
  } catch (err) {
    if (err instanceof AnnouncementCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Announcement not found.");
    }
    return apiInternalError(err);
  }
});
