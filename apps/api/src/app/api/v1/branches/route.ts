import { requireAuth } from "../../../../modules/auth/guards/require-auth";
import { requirePermission } from "../../../../modules/rbac/guards/require-permission";
import { createBranchSchema, listBranchesQuerySchema } from "@school-os/shared-validation";
import {
  createBranch,
  listBranchesForCaller,
  SchoolNotFoundError,
  BranchCodeTakenError,
  CrossTenantBranchAccessError,
} from "../../../../modules/branch/services/branch-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../shared/response";

export const GET = requireAuth(async (context, request) => {
  try {
    const params = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = listBranchesQuerySchema.safeParse(params);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid query parameters.");
    }
    const result = await listBranchesForCaller(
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

/** POST /v1/branches — requires branch:create (school_owner/school_administrator, or Super Admin). */
export const POST = requirePermission("branch:create", async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = createBranchSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid branch data.", fields);
    }
    const branch = await createBranch(
      parsed.data,
      context.userId,
      context.schoolId,
      context.isSuperAdmin,
    );
    return apiSuccess(branch, 201);
  } catch (err) {
    if (err instanceof SchoolNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { schoolId: err.message });
    }
    if (err instanceof BranchCodeTakenError) {
      return apiError("VALIDATION_FAILED", err.message, { code: err.message });
    }
    if (err instanceof CrossTenantBranchAccessError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});
