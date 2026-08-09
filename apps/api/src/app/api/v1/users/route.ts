import { requirePermission } from "../../../../modules/rbac/guards/require-permission";
import { inviteUserSchema, listUsersQuerySchema } from "@school-os/shared-validation";
import {
  inviteUser,
  listUsersForCaller,
  UserCrossTenantAccessError,
  EmailTakenError,
  BranchNotFoundError,
  InviteFailedError,
} from "../../../../modules/user/services/user-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../shared/response";

export const GET = requirePermission("user:read", async (context, request) => {
  try {
    const params = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = listUsersQuerySchema.safeParse(params);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid query parameters.");
    }
    const result = await listUsersForCaller(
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

export const POST = requirePermission("user:create", async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = inviteUserSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid user data.", fields);
    }
    const newUser = await inviteUser(
      parsed.data,
      context.userId,
      context.schoolId,
      context.isSuperAdmin,
    );
    return apiSuccess(newUser, 201);
  } catch (err) {
    if (err instanceof EmailTakenError) {
      return apiError("VALIDATION_FAILED", err.message, { email: err.message });
    }
    if (err instanceof BranchNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { branchId: err.message });
    }
    if (err instanceof InviteFailedError) {
      return apiError("VALIDATION_FAILED", err.message);
    }
    if (err instanceof UserCrossTenantAccessError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});
