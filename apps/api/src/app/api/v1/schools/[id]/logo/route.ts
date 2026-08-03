import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import { uploadSchoolLogo } from "../../../../../../modules/school/services/school-logo-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

export const POST = requirePermission("school:update", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";

    const formData = await request.formData();
    const file = formData.get("logo");
    if (!(file instanceof File)) {
      return apiError("VALIDATION_FAILED", "A file field named 'logo' is required.");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await uploadSchoolLogo({
      schoolId: id,
      actorUserId: context.userId,
      callerSchoolId: context.schoolId,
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
