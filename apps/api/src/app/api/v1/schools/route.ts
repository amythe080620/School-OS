import { requirePermission } from "../../../../modules/rbac/guards/require-permission";
import { requireAuth } from "../../../../modules/auth/guards/require-auth";
import { createSchoolSchema, listSchoolsQuerySchema } from "@school-os/shared-validation";
import {
  createSchool,
  listSchoolsForCaller,
  SlugTakenError,
} from "../../../../modules/school/services/school-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../shared/response";

/** GET /v1/schools — list (Super Admin: paginated/searchable/filterable; others: their own School only). */
export const GET = requireAuth(async (context, request) => {
  try {
    const params = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = listSchoolsQuerySchema.safeParse(params);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid query parameters.");
    }
    const result = await listSchoolsForCaller(parsed.data, context.isSuperAdmin, context.schoolId);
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

/** POST /v1/schools — create (Super Admin only, via requirePermission("school:create")). */
export const POST = requirePermission("school:create", async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = createSchoolSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid school data.", fields);
    }
    const school = await createSchool(parsed.data, context.userId);
    return apiSuccess(school, 201);
  } catch (err) {
    if (err instanceof SlugTakenError) {
      return apiError("VALIDATION_FAILED", err.message, { slug: err.message });
    }
    return apiInternalError(err);
  }
});
