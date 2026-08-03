import { requireAuth } from "../../../../modules/auth/guards/require-auth";
import { requirePermission } from "../../../../modules/rbac/guards/require-permission";
import { createClassSchema, listClassesQuerySchema } from "@school-os/shared-validation";
import {
  createClass,
  listClassesForCaller,
  BranchNotFoundError,
  AcademicSessionNotFoundError,
  ClassCodeTakenError,
  CrossTenantClassAccessError,
} from "../../../../modules/class/services/class-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../shared/response";

export const GET = requireAuth(async (context, request) => {
  try {
    const params = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = listClassesQuerySchema.safeParse(params);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid query parameters.");
    }
    const result = await listClassesForCaller(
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

export const POST = requirePermission("class:create", async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = createClassSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid class data.", fields);
    }
    const schoolClass = await createClass(
      parsed.data,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(schoolClass, 201);
  } catch (err) {
    if (err instanceof BranchNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { branchId: err.message });
    }
    if (err instanceof AcademicSessionNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { academicSessionId: err.message });
    }
    if (err instanceof ClassCodeTakenError) {
      return apiError("VALIDATION_FAILED", err.message, { code: err.message });
    }
    if (err instanceof CrossTenantClassAccessError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});
