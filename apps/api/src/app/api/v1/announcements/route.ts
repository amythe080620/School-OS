import { requirePermission } from "../../../../modules/rbac/guards/require-permission";
import {
  createAnnouncementSchema,
  listAnnouncementsQuerySchema,
} from "@school-os/shared-validation";
import {
  createAnnouncement,
  listAnnouncementsForCaller,
  BranchNotFoundError,
  AnnouncementCrossTenantAccessError,
} from "../../../../modules/announcement/services/announcement-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../shared/response";

export const GET = requirePermission("announcement:read", async (context, request) => {
  try {
    const params = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = listAnnouncementsQuerySchema.safeParse(params);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid query parameters.");
    }
    const result = await listAnnouncementsForCaller(
      parsed.data,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess({
      items: result.rows,
      page: parsed.data.page,
      pageSize: parsed.data.pageSize,
      total: result.total,
      totalPages: Math.max(1, Math.ceil(result.total / parsed.data.pageSize)),
    });
  } catch (err) {
    return apiInternalError(err);
  }
});

export const POST = requirePermission("announcement:create", async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = createAnnouncementSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid announcement data.", fields);
    }
    const newAnnouncement = await createAnnouncement(
      parsed.data,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(newAnnouncement, 201);
  } catch (err) {
    if (err instanceof BranchNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { branchId: err.message });
    }
    if (err instanceof AnnouncementCrossTenantAccessError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});
