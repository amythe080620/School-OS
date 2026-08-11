import { getDatabaseClient, schema, validateAvatarFile, uploadFile } from "@school-os/database";
import { setStudentPhotoReference } from "./student-service";

/** Student Photo Upload (Task 2.8) - mirrors teacher-photo-service.ts exactly. */
export type StudentPhotoUploadResult =
  | { success: true; fileReferenceId: string }
  | { success: false; error: { code: string; message: string } };

export async function uploadStudentPhoto(params: {
  studentId: string;
  schoolId: string;
  actorUserId: string;
  callerSchoolId: string | null;
  callerBranchId: string | null;
  callerIsSuperAdmin: boolean;
  fileName: string;
  mimeType: string;
  data: Buffer;
}): Promise<StudentPhotoUploadResult> {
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

  await setStudentPhotoReference(
    params.studentId,
    fileRef.id,
    params.actorUserId,
    params.callerSchoolId,
    params.callerBranchId,
    params.callerIsSuperAdmin,
  );

  return { success: true, fileReferenceId: fileRef.id };
}
