import { requirePermission } from "../../../../../modules/rbac/guards/require-permission";
import { updateParentSchema } from "@school-os/shared-validation";
import {
  getParent,
  updateParent,
  ParentCrossTenantAccessError,
} from "../../../../../modules/parent/services/parent-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

function idFromPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 1] ?? "";
}

export const GET = requirePermission("parent:read", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const p = await getParent(id, context.schoolId, context.isSuperAdmin);
    return apiSuccess(p);
  } catch (err) {
    if (err instanceof ParentCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Parent not found.");
    }
    return apiInternalError(err);
  }
});

export const PATCH = requirePermission("parent:update", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = updateParentSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid parent data.", fields);
    }
    const p = await updateParent(
      id,
      parsed.data,
      context.userId,
      context.schoolId,
      context.isSuperAdmin,
    );
    return apiSuccess(p);
  } catch (err) {
    if (err instanceof ParentCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Parent not found.");
    }
    return apiInternalError(err);
  }
});
