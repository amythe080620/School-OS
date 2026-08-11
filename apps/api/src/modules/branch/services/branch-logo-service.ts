import { getDatabaseClient, schema, validateAvatarFile, uploadFile } from "@school-os/database";
import { setBranchLogoReference } from "./branch-service";

/** Branch Logo Upload (Task 2.2) - mirrors school-logo-service.ts exactly. */
export type BranchLogoUploadResult =
  | { success: true; fileReferenceId: string }
  | { success: false; error: { code: string; message: string } };

export async function uploadBranchLogo(params: {
  branchId: string;
  schoolId: string;
  actorUserId: string;
  callerSchoolId: string | null;
  callerBranchId: string | null;
  callerIsSuperAdmin: boolean;
  fileName: string;
  mimeType: string;
  data: Buffer;
}): Promise<BranchLogoUploadResult> {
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

  await setBranchLogoReference(
    params.branchId,
    fileRef.id,
    params.actorUserId,
    params.callerSchoolId,
    params.callerBranchId,
    params.callerIsSuperAdmin,
  );

  return { success: true, fileReferenceId: fileRef.id };
}
