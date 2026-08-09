import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import { uploadParentPhoto } from "../../../../../../modules/parent/services/parent-photo-service";
import { getParent } from "../../../../../../modules/parent/services/parent-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

export const POST = requirePermission("parent:update", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";

    const p = await getParent(id, context.schoolId, context.isSuperAdmin);

    const formData = await request.formData();
    const file = formData.get("photo");
    if (!(file instanceof File)) {
      return apiError("VALIDATION_FAILED", "A file field named 'photo' is required.");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await uploadParentPhoto({
      parentId: id,
      schoolId: p.schoolId,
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
