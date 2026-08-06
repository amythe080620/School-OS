import { z } from "zod";
import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import { addTeacherSubjectSchema } from "@school-os/shared-validation";
import {
  getTeacherSubjects,
  addTeacherSubject,
  removeTeacherSubject,
  CrossTenantTeacherAccessError,
  SubjectNotFoundError,
  AcademicSessionNotFoundError,
} from "../../../../../../modules/teacher/services/teacher-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

function idFromSubjectsPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 2] ?? "";
}

export const GET = requirePermission("teacher:read", async (context, request) => {
  try {
    const id = idFromSubjectsPath(request.nextUrl.pathname);
    const mappings = await getTeacherSubjects(
      id,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(mappings);
  } catch (err) {
    if (err instanceof CrossTenantTeacherAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Teacher not found.");
    }
    return apiInternalError(err);
  }
});

export const POST = requirePermission("teacher:update", async (context, request) => {
  try {
    const id = idFromSubjectsPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = addTeacherSubjectSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "A Subject and Academic Session are required.");
    }
    const mapping = await addTeacherSubject(
      id,
      parsed.data,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(mapping, 201);
  } catch (err) {
    if (err instanceof CrossTenantTeacherAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Teacher not found.");
    }
    if (err instanceof SubjectNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { subjectId: err.message });
    }
    if (err instanceof AcademicSessionNotFoundError) {
      return apiError("VALIDATION_FAILED", err.message, { academicSessionId: err.message });
    }
    return apiInternalError(err);
  }
});

const removeSchema = z.object({
  subjectId: z.string().uuid(),
  academicSessionId: z.string().uuid(),
});

export const DELETE = requirePermission("teacher:update", async (context, request) => {
  try {
    const id = idFromSubjectsPath(request.nextUrl.pathname);
    const body = await request.json().catch(() => null);
    const parsed = removeSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "A Subject and Academic Session are required.");
    }
    await removeTeacherSubject(
      id,
      parsed.data.subjectId,
      parsed.data.academicSessionId,
      context.userId,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess({ removed: true });
  } catch (err) {
    if (err instanceof CrossTenantTeacherAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Teacher not found.");
    }
    return apiInternalError(err);
  }
});
