import { requireAuth } from "../../../../modules/auth/guards/require-auth";
import { requirePermission } from "../../../../modules/rbac/guards/require-permission";
import {
  createAcademicSessionSchema,
  listAcademicSessionsQuerySchema,
} from "@school-os/shared-validation";
import {
  createAcademicSession,
  listAcademicSessionsForCaller,
  SchoolNotFoundError,
  SessionCodeTakenError,
  CrossTenantSessionAccessError,
} from "../../../../modules/academic-session/services/academic-session-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../shared/response";

export const GET = requireAuth(async (context, request) => {
  try {
    const params = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = listAcademicSessionsQuerySchema.safeParse(params);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid query parameters.");
    }
    const result = await listAcademicSessionsForCaller(
      parsed.data,
      context.schoolId,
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

export const POST = requirePermission("academic_session:create", async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = createAcademicSessionSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid session data.", fields);
    }
    const session = await createAcademicSession(
      parsed.data,
      context.userId,
      context.schoolId,
      context.isSuperAdmin,
    );
    return apiSuccess(session, 201);
  } catch (err) {
    if (err instanceof SchoolNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { schoolId: err.message });
    }
    if (err instanceof SessionCodeTakenError) {
      return apiError("VALIDATION_FAILED", err.message, { code: err.message });
    }
    if (err instanceof CrossTenantSessionAccessError) {
      return apiError("AUTHZ_PERMISSION_DENIED", err.message);
    }
    return apiInternalError(err);
  }
});
