import { getDatabaseClient, schema, validateAvatarFile, uploadFile } from "@school-os/database";
import { setOwnAvatar } from "./profile-service";

/**
 * Avatar Upload (Task 1.9).
 *
 * Orchestrates: validate (packages/database/src/storage.ts's
 * validateAvatarFile) -> upload to Storage (uploadFile) -> create a
 * file_reference row (03_DATABASE_ARCHITECTURE.md Section 3.11 - the
 * database-side pointer, never raw bytes) -> update the caller's own
 * user_account.avatar_file_id (profile-service.ts's setOwnAvatar, which
 * already enforces the own-profile-only boundary).
 *
 * "Profile upload is validated" (Task 1.9's explicit security
 * requirement): validation happens BEFORE any Storage or database write -
 * an invalid file never reaches Storage, consistent with
 * 09_SECURITY_GUIDE.md Section 16's "file size and type restrictions are
 * enforced at the API layer before the file reaches storage."
 */

export type AvatarUploadResult =
  | { success: true; fileReferenceId: string }
  | { success: false; error: { code: string; message: string } };

export async function uploadAvatar(params: {
  userId: string;
  schoolId: string | null;
  fileName: string;
  mimeType: string;
  data: Buffer;
}): Promise<AvatarUploadResult> {
  const validationError = validateAvatarFile(params.mimeType, params.data.byteLength, params.data);
  if (validationError) {
    return { success: false, error: validationError };
  }

  // A user with no School (Super Admin only, per
  // 03_DATABASE_ARCHITECTURE.md Section 3.3) cannot upload a
  // tenant-scoped file - file_reference.school_id is NOT NULL by design
  // (schema/integrity.ts). Super Admin avatar upload is out of Task 1.9's
  // scope (no Super Admin UI exists yet) - this is a deliberate,
  // documented limitation, not an oversight.
  if (!params.schoolId) {
    return {
      success: false,
      error: {
        code: "NO_SCHOOL_CONTEXT",
        message: "Avatar upload requires an active School context.",
      },
    };
  }

  const { storagePath } = await uploadFile({
    schoolId: params.schoolId,
    userId: params.userId,
    fileName: params.fileName,
    mimeType: params.mimeType,
    data: params.data,
  });

  const db = getDatabaseClient();
  const [fileRef] = await db
    .insert(schema.fileReference)
    .values({
      schoolId: params.schoolId,
      storagePath,
      fileName: params.fileName,
      mimeType: params.mimeType,
      sizeBytes: params.data.byteLength,
      uploadedBy: params.userId,
    })
    .returning({ id: schema.fileReference.id });

  if (!fileRef) {
    return {
      success: false,
      error: { code: "INTERNAL_ERROR", message: "Failed to record uploaded file." },
    };
  }

  await setOwnAvatar(params.userId, fileRef.id);

  return { success: true, fileReferenceId: fileRef.id };
}
