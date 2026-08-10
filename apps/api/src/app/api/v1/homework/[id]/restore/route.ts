import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import {
  restoreHomework,
  HomeworkCrossTenantAccessError,
} from "../../../../../../modules/homework/services/homework-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

export const POST = requirePermission("homework:delete", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";
    const homeworkRow = await restoreHomework(
      id,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(homeworkRow);
  } catch (err) {
    if (err instanceof HomeworkCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Homework not found.");
    }
    return apiInternalError(err);
  }
});
