import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import { updateHomeworkSubmissionSchema } from "@school-os/shared-validation";
import {
  updateHomeworkSubmission,
  SubmissionNotFoundError,
  HomeworkCrossTenantAccessError,
} from "../../../../../../modules/homework/services/homework-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

function idFromPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 1] ?? "";
}

export const PATCH = requirePermission("homework:update", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = updateHomeworkSubmissionSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid submission data.");
    }
    const updated = await updateHomeworkSubmission(
      id,
      parsed.data,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(updated);
  } catch (err) {
    if (err instanceof SubmissionNotFoundError) {
      return apiError("RESOURCE_NOT_FOUND", err.message);
    }
    if (err instanceof HomeworkCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Homework not found.");
    }
    return apiInternalError(err);
  }
});
