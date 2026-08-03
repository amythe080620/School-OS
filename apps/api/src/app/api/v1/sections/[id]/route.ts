import { requirePermission } from "../../../../../modules/rbac/guards/require-permission";
import { updateSectionSchema } from "@school-os/shared-validation";
import {
  getSection,
  updateSection,
  CrossTenantSectionAccessError,
  SectionCodeTakenError,
} from "../../../../../modules/section/services/section-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

function idFromPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 1] ?? "";
}

export const GET = requirePermission("section:read", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const section = await getSection(id, context.schoolId, context.branchId, context.isSuperAdmin);
    return apiSuccess(section);
  } catch (err) {
    if (err instanceof CrossTenantSectionAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Section not found.");
    }
    return apiInternalError(err);
  }
});

export const PATCH = requirePermission("section:update", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = updateSectionSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid section data.", fields);
    }
    const section = await updateSection(
      id,
      parsed.data,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(section);
  } catch (err) {
    if (err instanceof CrossTenantSectionAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Section not found.");
    }
    if (err instanceof SectionCodeTakenError) {
      return apiError("VALIDATION_FAILED", err.message, { code: err.message });
    }
    return apiInternalError(err);
  }
});
