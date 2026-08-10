import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  getHomeworkSubmissions,
  HomeworkCrossTenantAccessError,
} from "../../../../../../modules/homework/services/homework-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

export const GET = requirePermission("homework:read", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const submissions = await getHomeworkSubmissions(
      id,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(submissions);
  } catch (err) {
    if (err instanceof HomeworkCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Homework not found.");
    }
    return apiInternalError(err);
  }
});
