import { z } from "zod";
import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import { addSubjectAvailabilitySchema } from "@school-os/shared-validation";
import {
  getSubjectAvailability,
  addSubjectAvailability,
  removeSubjectAvailability,
  CrossTenantSubjectAccessError,
  BranchNotFoundError,
  AcademicSessionNotFoundError,
} from "../../../../../../modules/subject/services/subject-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

function idFromAvailabilityPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 2] ?? "";
}

/** GET /v1/subjects/[id]/availability — list the Branch+Session mappings for a Subject. */
export const GET = requirePermission("subject:read", async (context, request) => {
  try {
    const id = idFromAvailabilityPath(request.nextUrl.pathname);
    const availability = await getSubjectAvailability(id, context.schoolId, context.isSuperAdmin);
    return apiSuccess(availability);
  } catch (err) {
    if (err instanceof CrossTenantSubjectAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Subject not found.");
    }
    return apiInternalError(err);
  }
});

/** POST /v1/subjects/[id]/availability — add a Branch+Session mapping. */
export const POST = requirePermission("subject:update", async (context, request) => {
  try {
    const id = idFromAvailabilityPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = addSubjectAvailabilitySchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "A Branch and Academic Session are required.");
    }
    const availability = await addSubjectAvailability(
      id,
      parsed.data,
      context.userId,
      context.schoolId,
      context.isSuperAdmin,
    );
    return apiSuccess(availability, 201);
  } catch (err) {
    if (err instanceof CrossTenantSubjectAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Subject not found.");
    }
    if (err instanceof BranchNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { branchId: err.message });
    }
    if (err instanceof AcademicSessionNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { academicSessionId: err.message });
    }
    return apiInternalError(err);
  }
});

const removeSchema = z.object({
  branchId: z.string().uuid(),
  academicSessionId: z.string().uuid(),
});

/** DELETE /v1/subjects/[id]/availability — remove a Branch+Session mapping. */
export const DELETE = requirePermission("subject:update", async (context, request) => {
  try {
    const id = idFromAvailabilityPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = removeSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "A Branch and Academic Session are required.");
    }
    await removeSubjectAvailability(
      id,
      parsed.data.branchId,
      parsed.data.academicSessionId,
      context.userId,
      context.schoolId,
      context.isSuperAdmin,
    );
    return apiSuccess({ removed: true });
  } catch (err) {
    if (err instanceof CrossTenantSubjectAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Subject not found.");
    }
    return apiInternalError(err);
  }
});
