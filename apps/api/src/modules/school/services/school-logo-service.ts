import { getDatabaseClient, schema, validateAvatarFile, uploadFile } from "@school-os/database";
import { setSchoolLogoReference } from "./school-service";

/**
 * School Logo Upload (Task 2.1). Reuses Task 1.9's storage validation
 * (validateAvatarFile - the same JPEG/PNG/WebP + 5MB rules apply equally
 * to a School logo, no reason to duplicate the rule set) and upload
 * primitives, wired through the same validate-then-upload-then-record
 * ordering established there: nothing invalid ever reaches Storage.
 * Tenant-match enforcement happens inside setSchoolLogoReference
 * (school-service.ts) - this function does not duplicate that check.
 */
export type SchoolLogoUploadResult =
  | { success: true; fileReferenceId: string }
  | { success: false; error: { code: string; message: string } };

export async function uploadSchoolLogo(params: {
  schoolId: string;
  actorUserId: string;
  callerSchoolId: string | null;
  callerIsSuperAdmin: boolean;
  fileName: string;
  mimeType: string;
  data: Buffer;
}): Promise<SchoolLogoUploadResult> {
  const validationError = validateAvatarFile(params.mimeType, params.data.byteLength, params.data);
  if (validationError) {
    return { success: false, error: validationError };
  }

  const { storagePath } = await uploadFile({
    schoolId: params.schoolId,
    userId: params.actorUserId,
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
      uploadedBy: params.actorUserId,
    })
    .returning({ id: schema.fileReference.id });

  if (!fileRef) {
    return {
      success: false,
      error: { code: "INTERNAL_ERROR", message: "Failed to record uploaded logo." },
    };
  }

  await setSchoolLogoReference(
    params.schoolId,
    fileRef.id,
    params.actorUserId,
    params.callerSchoolId,
    params.callerIsSuperAdmin,
  );

  return { success: true, fileReferenceId: fileRef.id };
}
