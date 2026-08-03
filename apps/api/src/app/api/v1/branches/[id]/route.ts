import { requirePermission } from "../../../../../modules/rbac/guards/require-permission";
import { updateBranchSchema } from "@school-os/shared-validation";
import {
  getBranch,
  updateBranch,
  CrossTenantBranchAccessError,
  BranchCodeTakenError,
} from "../../../../../modules/branch/services/branch-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

function idFromPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 1] ?? "";
}

export const GET = requirePermission("branch:read", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const branch = await getBranch(id, context.schoolId, context.branchId, context.isSuperAdmin);
    return apiSuccess(branch);
  } catch (err) {
    if (err instanceof CrossTenantBranchAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Branch not found.");
    }
    return apiInternalError(err);
  }
});

export const PATCH = requirePermission("branch:update", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = updateBranchSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid branch data.", fields);
    }
    const branch = await updateBranch(
      id,
      parsed.data,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(branch);
  } catch (err) {
    if (err instanceof CrossTenantBranchAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Branch not found.");
    }
    if (err instanceof BranchCodeTakenError) {
      return apiError("VALIDATION_FAILED", err.message, { code: err.message });
    }
    return apiInternalError(err);
  }
});
