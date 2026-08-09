import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import { uploadStudentPhoto } from "../../../../../../modules/student/services/student-photo-service";
import { getStudent } from "../../../../../../modules/student/services/student-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

export const POST = requirePermission("student:update", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";

    const student = await getStudent(id, context.schoolId, context.branchId, context.isSuperAdmin);

    const formData = await request.formData();
    const file = formData.get("photo");
    if (!(file instanceof File)) {
      return apiError("VALIDATION_FAILED", "A file field named 'photo' is required.");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await uploadStudentPhoto({
      studentId: id,
      schoolId: student.schoolId,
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
    return apiSuccess({ fileReferenceId: result.fileReferenceId });
  } catch (err) {
    return apiInternalError(err);
  }
});
