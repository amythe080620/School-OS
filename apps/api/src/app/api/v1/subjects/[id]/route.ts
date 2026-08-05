import { requirePermission } from "../../../../../modules/rbac/guards/require-permission";
import { updateSubjectSchema } from "@school-os/shared-validation";
import {
  getSubject,
  updateSubject,
  CrossTenantSubjectAccessError,
  SubjectCodeTakenError,
} from "../../../../../modules/subject/services/subject-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

function idFromPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 1] ?? "";
}

export const GET = requirePermission("subject:read", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const subject = await getSubject(id, context.schoolId, context.isSuperAdmin);
    return apiSuccess(subject);
  } catch (err) {
    if (err instanceof CrossTenantSubjectAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Subject not found.");
    }
    return apiInternalError(err);
  }
});

export const PATCH = requirePermission("subject:update", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = updateSubjectSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid subject data.", fields);
    }
    const subject = await updateSubject(
      id,
      parsed.data,
      context.userId,
      context.schoolId,
      context.isSuperAdmin,
    );
    return apiSuccess(subject);
  } catch (err) {
    if (err instanceof CrossTenantSubjectAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Subject not found.");
    }
    if (err instanceof SubjectCodeTakenError) {
      return apiError("VALIDATION_FAILED", err.message, { code: err.message });
    }
    return apiInternalError(err);
  }
});
