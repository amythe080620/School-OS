import { requirePermission } from "../../../../../modules/rbac/guards/require-permission";
import { updateHomeworkSchema } from "@school-os/shared-validation";
import {
  getHomework,
  updateHomework,
  HomeworkCrossTenantAccessError,
} from "../../../../../modules/homework/services/homework-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

function idFromPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 1] ?? "";
}

export const GET = requirePermission("homework:read", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const homeworkRow = await getHomework(
      id,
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

export const PATCH = requirePermission("homework:update", async (context, request) => {
  try {
    const id = idFromPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = updateHomeworkSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid homework data.");
    }
    const updated = await updateHomework(
      id,
      parsed.data,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(updated);
  } catch (err) {
    if (err instanceof HomeworkCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Homework not found.");
    }
    return apiInternalError(err);
  }
});
