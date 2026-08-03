import { requirePermission } from "../../../../../modules/rbac/guards/require-permission";
import { updateSchoolSchema } from "@school-os/shared-validation";
import {
  getSchool,
  updateSchool,
  CrossTenantSchoolAccessError,
  SlugTakenError,
} from "../../../../../modules/school/services/school-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

function idFromPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 1] ?? "";
}

/** GET /v1/schools/[id] — requires school:read; tenant-match enforced in the service. */
export const GET = requirePermission("school:read", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const school = await getSchool(id, context.schoolId, context.isSuperAdmin);
    return apiSuccess(school);
  } catch (err) {
    if (err instanceof CrossTenantSchoolAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "School not found.");
    }
    return apiInternalError(err);
  }
});

/** PATCH /v1/schools/[id] — requires school:update; tenant-match enforced in the service. */
export const PATCH = requirePermission("school:update", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = updateSchoolSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid school data.", fields);
    }
    const school = await updateSchool(
      id,
      parsed.data,
      context.userId,
      context.schoolId,
      context.isSuperAdmin,
    );
    return apiSuccess(school);
  } catch (err) {
    if (err instanceof CrossTenantSchoolAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "School not found.");
    }
    if (err instanceof SlugTakenError) {
      return apiError("VALIDATION_FAILED", err.message, { slug: err.message });
    }
    return apiInternalError(err);
  }
});
