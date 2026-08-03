import { requirePermission } from "../../../../../modules/rbac/guards/require-permission";
import { updateClassSchema } from "@school-os/shared-validation";
import {
  getClass,
  updateClass,
  CrossTenantClassAccessError,
  ClassCodeTakenError,
} from "../../../../../modules/class/services/class-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

function idFromPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 1] ?? "";
}

export const GET = requirePermission("class:read", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const schoolClass = await getClass(
      id,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(schoolClass);
  } catch (err) {
    if (err instanceof CrossTenantClassAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Class not found.");
    }
    return apiInternalError(err);
  }
});

export const PATCH = requirePermission("class:update", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = updateClassSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid class data.", fields);
    }
    const schoolClass = await updateClass(
      id,
      parsed.data,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(schoolClass);
  } catch (err) {
    if (err instanceof CrossTenantClassAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Class not found.");
    }
    if (err instanceof ClassCodeTakenError) {
      return apiError("VALIDATION_FAILED", err.message, { code: err.message });
    }
    return apiInternalError(err);
  }
});
