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
