import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import { uploadStudentDocument } from "../../../../../../modules/student/services/student-document-service";
import {
  getStudent,
  getStudentDocuments,
  CrossTenantStudentAccessError,
} from "../../../../../../modules/student/services/student-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

function idFromDocumentsPath(pathname: string): string {
  const parts = pathname.split("/");
  return parts[parts.length - 2] ?? "";
}

export const GET = requirePermission("student:read", async (context, request) => {
  try {
    const id = idFromDocumentsPath(request.nextUrl.pathname);
    const documents = await getStudentDocuments(
      id,
      context.schoolId,
      context.branchId,
      context.isSuperAdmin,
    );
    return apiSuccess(documents);
  } catch (err) {
    if (err instanceof CrossTenantStudentAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Student not found.");
    }
    return apiInternalError(err);
  }
});

export const POST = requirePermission("student:update", async (context, request) => {
  try {
    const id = idFromDocumentsPath(request.nextUrl.pathname);

    const student = await getStudent(id, context.schoolId, context.branchId, context.isSuperAdmin);

    const formData = await request.formData();
    const file = formData.get("document");
    if (!(file instanceof File)) {
      return apiError("VALIDATION_FAILED", "A file field named 'document' is required.");
    }
    const documentType = formData.get("documentType");

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await uploadStudentDocument({
      studentId: id,
      schoolId: student.schoolId,
      documentType: typeof documentType === "string" ? documentType : undefined,
      actorUserId: context.userId,
      callerSchoolId: context.schoolId,
      callerBranchId: context.branchId,
      callerIsSuperAdmin: context.isSuperAdmin,
      fileName: file.name,
      mimeType: file.type,
      data: buffer,
    });

    if (!result.success) {
      return apiError("VALIDATION_FAILED", result.error.message, { code: result.error.code });
    }
    return apiSuccess(
      { documentId: result.documentId, fileReferenceId: result.fileReferenceId },
      201,
    );
  } catch (err) {
    if (err instanceof CrossTenantStudentAccessError) {
      return apiError("RESOURCE_NOT_FOUND", "Student not found.");
    }
    return apiInternalError(err);
  }
});
