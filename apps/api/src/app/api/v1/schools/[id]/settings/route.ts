import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import { schoolSettingsSchema } from "@school-os/shared-validation";
import {
  getSchoolSettings,
  updateSchoolSettingsForCaller,
} from "../../../../../../modules/school/services/school-settings-service";
import { CrossTenantSchoolAccessError } from "../../../../../../modules/school/services/school-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

function idFromSettingsPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 2] ?? "";
}

export const GET = requirePermission("school:read", async (context, request) => {
  try {
    const id = idFromSettingsPath(request.nextUrl.pathname);
    const settings = await getSchoolSettings(id, context.schoolId, context.isSuperAdmin);
    return apiSuccess(settings);
  } catch (err) {
    if (err instanceof CrossTenantSchoolAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "School not found.");
    }
    return apiInternalError(err);
  }
});

export const PATCH = requirePermission("school:update", async (context, request) => {
  try {
    const id = idFromSettingsPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = schoolSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid settings data.");
    }
    await updateSchoolSettingsForCaller(
      id,
      parsed.data,
      context.userId,
      context.schoolId,
      context.isSuperAdmin,
    );
    return apiSuccess({ updated: true });
  } catch (err) {
    if (err instanceof CrossTenantSchoolAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "School not found.");
    }
    return apiInternalError(err);
  }
});
