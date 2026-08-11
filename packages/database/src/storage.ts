import type { SupabaseClient } from "@supabase/supabase-js";
import { getServerEnv } from "@school-os/config";
import { getAdminClient } from "./supabase/admin-client";

/**
 * Storage utilities — thin wrapper over Supabase Storage
 * (02_SYSTEM_ARCHITECTURE.md Section 10's File/Media Service, backed by
 * Supabase per DEC-002).
 *
 * Bucket name comes from SUPABASE_STORAGE_BUCKET_NAME
 * (packages/config/src/env-schema.ts), never hardcoded here, so
 * Development/Staging/Production can use differently-named buckets without
 * a code change (08_DEPLOYMENT_GUIDE.md Section 3).
 *
 * This module only wraps bucket/object existence and reachability checks
 * for Task 1.5's health-check purposes - actual file upload/download
 * business logic belongs to the File/Media Service implementation in a
 * later task, per 02_SYSTEM_ARCHITECTURE.md Section 10 and
 * 09_SECURITY_GUIDE.md Section 16 (auth + tenant-context checks required
 * before any real upload/download).
 */

export function getStorageBucketName(): string {
  return getServerEnv().SUPABASE_STORAGE_BUCKET_NAME;
}

export interface StorageHealthResult {
  reachable: boolean;
  bucketExists: boolean;
  bucketName: string;
  error?: string;
}

/**
 * Checks whether the configured Storage bucket is reachable and exists.
 * Uses the Admin Client (service role) since bucket-existence checks are
 * an infrastructure concern, not a tenant-scoped operation.
 */
export async function checkStorageHealth(
  client: SupabaseClient = getAdminClient(),
): Promise<StorageHealthResult> {
  const bucketName = getStorageBucketName();

  try {
    const { data, error } = await client.storage.getBucket(bucketName);

    if (error) {
      return { reachable: true, bucketExists: false, bucketName, error: error.message };
    }

    return { reachable: true, bucketExists: Boolean(data), bucketName };
  } catch (err) {
    return {
      reachable: false,
      bucketExists: false,
      bucketName,
      error: err instanceof Error ? err.message : "Unknown storage error",
    };
  }
}

/**
 * Real file upload (Task 1.9 - the "later task" this module's original
 * docblock anticipated). Enforces 09_SECURITY_GUIDE.md Section 16's File
 * Upload Security requirements at this layer, before the file ever
 * reaches Supabase Storage: content-type validated against an explicit
 * allow-list (never trusted from the client-supplied filename/extension
 * alone) and a hard size ceiling - both checked here, not deferred to the
 * storage provider.
 *
 * Callers (avatar-service.ts) are responsible for authentication/tenant-
 * context/authorization checks BEFORE calling this - this function only
 * validates the file itself, consistent with the layered-validation
 * principle already fixed in 04_API_STANDARDS.md Section 21.
 */
const ALLOWED_AVATAR_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/**
 * Content-based file type inspection (Phase 7 security hardening -
 * 09_SECURITY_GUIDE.md's explicit requirement: "file type is validated
 * by content inspection (not solely by client-supplied filename/
 * extension)"). validateAvatarFile previously trusted only the
 * browser-supplied Content-Type header, which is trivially spoofable -
 * this checks the actual leading bytes (magic numbers) of each allowed
 * format instead, so a renamed/relabeled non-image file is rejected
 * even if its declared mimeType claims otherwise.
 */
function matchesDeclaredImageContent(mimeType: string, data: Buffer | Uint8Array): boolean {
  const bytes = data instanceof Buffer ? data : Buffer.from(data);
  if (mimeType === "image/jpeg") {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === "image/png") {
    const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    return bytes.length >= 8 && pngSignature.every((byte, i) => bytes[i] === byte);
  }
  if (mimeType === "image/webp") {
    return (
      bytes.length >= 12 &&
      bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
      bytes.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}
const MAX_AVATAR_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

/**
 * Task 2.8: admission documents (birth certificates, ID scans, transfer
 * certificates) are typically scanned images OR PDFs, unlike a profile
 * photo - a wider allowed-type set and a larger size ceiling than
 * validateAvatarFile below, added as a new function rather than
 * modifying that one (which Tasks 1.9/2.1 already established for the
 * photo/logo use case specifically).
 */
const ALLOWED_DOCUMENT_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;
const MAX_DOCUMENT_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

export function validateDocumentFile(
  mimeType: string,
  sizeBytes: number,
): FileValidationError | null {
  if (
    !ALLOWED_DOCUMENT_MIME_TYPES.includes(mimeType as (typeof ALLOWED_DOCUMENT_MIME_TYPES)[number])
  ) {
    return {
      code: "INVALID_MIME_TYPE",
      message: `File type "${mimeType}" is not allowed. Use JPEG, PNG, WebP, or PDF.`,
    };
  }
  if (sizeBytes > MAX_DOCUMENT_SIZE_BYTES) {
    return {
      code: "FILE_TOO_LARGE",
      message: `File exceeds the 10MB size limit.`,
    };
  }
  return null;
}

export interface FileValidationError {
  code: "INVALID_MIME_TYPE" | "FILE_TOO_LARGE" | "CONTENT_MISMATCH";
  message: string;
}

export function validateAvatarFile(
  mimeType: string,
  sizeBytes: number,
  data: Buffer | Uint8Array,
): FileValidationError | null {
  if (!ALLOWED_AVATAR_MIME_TYPES.includes(mimeType as (typeof ALLOWED_AVATAR_MIME_TYPES)[number])) {
    return {
      code: "INVALID_MIME_TYPE",
      message: `File type "${mimeType}" is not allowed. Use JPEG, PNG, or WebP.`,
    };
  }
  if (sizeBytes > MAX_AVATAR_SIZE_BYTES) {
    return {
      code: "FILE_TOO_LARGE",
      message: `File exceeds the 5MB size limit.`,
    };
  }
  if (!matchesDeclaredImageContent(mimeType, data)) {
    return {
      code: "CONTENT_MISMATCH",
      message:
        "The file's actual content does not match its declared type. The file may be corrupted or mislabeled.",
    };
  }
  return null;
}

export interface UploadResult {
  storagePath: string;
}

/**
 * Uploads a validated file buffer to Storage under a tenant-scoped path
 * (schoolId/userId/filename) - the tenant-scoping in the PATH itself is a
 * second, structural layer of isolation beyond the database's
 * file_reference.school_id column (03_DATABASE_ARCHITECTURE.md Section
 * 1.3's layered-enforcement principle applied to object storage, not only
 * SQL tables).
 */
export async function uploadFile(params: {
  schoolId: string;
  userId: string;
  fileName: string;
  mimeType: string;
  data: Buffer | Uint8Array;
  client?: SupabaseClient;
}): Promise<UploadResult> {
  const client = params.client ?? getAdminClient();
  const bucketName = getStorageBucketName();
  const storagePath = `${params.schoolId}/${params.userId}/${Date.now()}-${params.fileName}`;

  const { error } = await client.storage.from(bucketName).upload(storagePath, params.data, {
    contentType: params.mimeType,
    upsert: false,
  });

  if (error) {
    throw new Error(`Storage upload failed: ${error.message}`);
  }

  return { storagePath };
}
