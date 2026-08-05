import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  restoreSubject,
  CrossTenantSubjectAccessError,
} from "../../../../../../modules/subject/services/subject-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

export const POST = requirePermission("subject:delete", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const subject = await restoreSubject(
      id,
      context.userId,
      context.schoolId,
      context.isSuperAdmin,
    );
    return apiSuccess(subject);
  } catch (err) {
    if (err instanceof CrossTenantSubjectAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Subject not found.");
    }
    return apiInternalError(err);
  }
});
