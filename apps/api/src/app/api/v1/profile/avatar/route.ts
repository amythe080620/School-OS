import { requireAuth } from "../../../../../modules/auth/guards/require-auth";
import { uploadAvatar } from "../../../../../modules/profile/services/avatar-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

/**
 * POST /v1/profile/avatar — multipart/form-data (04_API_STANDARDS.md
 * Section 22's documented exception to the application/json rule).
 * Uploads to the caller's own profile only - avatar-service.ts's
 * uploadAvatar takes context.userId from requireAuth, never a
 * client-supplied target user.
 */
export const POST = requireAuth(async (context, request) => {
  try {
    const formData = await request.formData();
    const file = formData.get("avatar");

    if (!(file instanceof File)) {
      return apiError("VALIDATION_FAILED", "A file field named 'avatar' is required.");
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    const result = await uploadAvatar({
      userId: context.userId,
      schoolId: context.schoolId,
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
