import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import { addStudentGuardianRelationshipSchema } from "@school-os/shared-validation";
import {
  getParentRelationships,
  addStudentGuardianRelationship,
  ParentCrossTenantAccessError,
  StudentNotFoundError,
  DuplicateRelationshipError,
} from "../../../../../../modules/parent/services/parent-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

function idFromRelationshipsPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 2] ?? "";
}

export const GET = requirePermission("parent:read", async (context, request) => {
  try {
    const id = idFromRelationshipsPath(request.nextUrl.pathname);
    const relationships = await getParentRelationships(id, context.schoolId, context.isSuperAdmin);
    return apiSuccess(relationships);
  } catch (err) {
    if (err instanceof ParentCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Parent not found.");
    }
    return apiInternalError(err);
  }
});

/**
 * No DELETE endpoint exists here: "Existing relationship history must
 * remain intact" (Task 2.9's business rule) - relationships are
 * additive only.
 */
export const POST = requirePermission("parent:update", async (context, request) => {
  try {
    const id = idFromRelationshipsPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = addStudentGuardianRelationshipSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "A Student must be selected.");
    }
    const relationship = await addStudentGuardianRelationship(
      id,
      parsed.data,
      context.userId,
      context.schoolId,
      context.isSuperAdmin,
    );
    return apiSuccess(relationship, 201);
  } catch (err) {
    if (err instanceof ParentCrossTenantAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Parent not found.");
    }
    if (err instanceof StudentNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { studentId: err.message });
    }
    if (err instanceof DuplicateRelationshipError) {
      return apiError("VALIDATION_FAILED", err.message);
    }
    return apiInternalError(err);
  }
});
