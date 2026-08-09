import { requireAuth } from "../../../../modules/auth/guards/require-auth";
import { requirePermission } from "../../../../modules/rbac/guards/require-permission";
import { createParentSchema, listParentsQuerySchema } from "@school-os/shared-validation";
import {
  createParent,
  listParentsForCaller,
  ParentCrossTenantAccessError,
} from "../../../../modules/parent/services/parent-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../shared/response";

export const GET = requireAuth(async (context, request) => {
  try {
    const params = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = listParentsQuerySchema.safeParse(params);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid query parameters.");
    }
    const result = await listParentsForCaller(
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

export const POST = requirePermission("parent:create", async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = createParentSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid parent data.", fields);
    }
    const newParent = await createParent(
      parsed.data,
      context.userId,
      context.schoolId,
      context.isSuperAdmin,
    );
    return apiSuccess(newParent, 201);
  } catch (err) {
    if (err instanceof ParentCrossTenantAccessError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});
