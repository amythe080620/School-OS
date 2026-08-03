import { requirePermission } from "../../../../../modules/rbac/guards/require-permission";
import { updateAcademicSessionSchema } from "@school-os/shared-validation";
import {
  getAcademicSession,
  updateAcademicSession,
  CrossTenantSessionAccessError,
  SessionCodeTakenError,
  SessionClosedError,
} from "../../../../../modules/academic-session/services/academic-session-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

function idFromPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 1] ?? "";
}

export const GET = requirePermission("academic_session:read", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const session = await getAcademicSession(id, context.schoolId, context.isSuperAdmin);
    return apiSuccess(session);
  } catch (err) {
    if (err instanceof CrossTenantSessionAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Academic Session not found.");
    }
    return apiInternalError(err);
  }
});

export const PATCH = requirePermission("academic_session:update", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = updateAcademicSessionSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
      return apiError("VALIDATION_FAILED", "Invalid session data.", fields);
    }
    const session = await updateAcademicSession(
      id,
      parsed.data,
      context.userId,
      context.schoolId,
      context.isSuperAdmin,
    );
    return apiSuccess(session);
  } catch (err) {
    if (err instanceof CrossTenantSessionAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Academic Session not found.");
    }
    if (err instanceof SessionCodeTakenError) {
      return apiError("VALIDATION_FAILED", err.message, { code: err.message });
    }
    if (err instanceof SessionClosedError) {
      return apiError("VALIDATION_FAILED", err.message);
    }
    return apiInternalError(err);
  }
});
