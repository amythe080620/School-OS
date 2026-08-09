import { getDatabaseClient, schema, validateDocumentFile, uploadFile } from "@school-os/database";
import { addStudentDocument } from "./student-service";

/** Student Document Upload (Task 2.8) - uses validateDocumentFile (images + PDF), not validateAvatarFile. */
export type StudentDocumentUploadResult =
  | { success: true; documentId: string; fileReferenceId: string }
  | { success: false; error: { code: string; message: string } };

export async function uploadStudentDocument(params: {
  studentId: string;
  schoolId: string;
  documentType: string | undefined;
  actorUserId: string;
  callerSchoolId: string | null;
  callerBranchId: string | null;
  callerIsSuperAdmin: boolean;
  fileName: string;
  mimeType: string;
  data: Buffer;
}): Promise<StudentDocumentUploadResult> {
  const validationError = validateDocumentFile(params.mimeType, params.data.byteLength);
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
      error: { code: "INTERNAL_ERROR", message: "Failed to record uploaded document." },
    };
  }

  const doc = await addStudentDocument(
    params.studentId,
    fileRef.id,
    params.documentType,
    params.actorUserId,
    params.callerSchoolId,
    params.callerBranchId,
    params.callerIsSuperAdmin,
  );

  return { success: true, documentId: doc.id, fileReferenceId: fileRef.id };
}
