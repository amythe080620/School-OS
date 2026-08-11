import { getDatabaseClient, schema, validateAvatarFile, uploadFile } from "@school-os/database";
import { setTeacherPhotoReference } from "./teacher-service";

/** Teacher Profile Photo Upload (Task 2.7) - mirrors school-logo-service.ts/branch-logo-service.ts exactly. */
export type TeacherPhotoUploadResult =
  | { success: true; fileReferenceId: string }
  | { success: false; error: { code: string; message: string } };

export async function uploadTeacherPhoto(params: {
  teacherId: string;
  schoolId: string;
  actorUserId: string;
  callerSchoolId: string | null;
  callerBranchId: string | null;
  callerIsSuperAdmin: boolean;
  fileName: string;
  mimeType: string;
  data: Buffer;
}): Promise<TeacherPhotoUploadResult> {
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
      error: { code: "INTERNAL_ERROR", message: "Failed to record uploaded photo." },
    };
  }

  await setTeacherPhotoReference(
    params.teacherId,
    fileRef.id,
    params.actorUserId,
    params.callerSchoolId,
    params.callerBranchId,
    params.callerIsSuperAdmin,
  );

  return { success: true, fileReferenceId: fileRef.id };
}
