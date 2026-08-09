// Database Client (Drizzle, pooled Postgres connection)
export { getDatabaseClient, closeDatabaseClient, type DatabaseClientOptions } from "./client";

// Supabase clients
export { getAdminClient } from "./supabase/admin-client";
export { getUserClient } from "./supabase/user-client";
export { getServerClient, type ServerCookieAdapter } from "./supabase/server-client";

// Health checks and initialization
export {
  runHealthCheck,
  checkDatabaseHealth,
  checkAuthHealth,
  type HealthCheckResult,
} from "./health-check";
export { initializeDatabase, type InitializationResult } from "./init";

// Storage and Realtime
export {
  getStorageBucketName,
  checkStorageHealth,
  validateAvatarFile,
  validateDocumentFile,
  uploadFile,
  type StorageHealthResult,
  type FileValidationError,
  type UploadResult,
} from "./storage";
export { checkRealtimeHealth, type RealtimeHealthResult } from "./realtime";

// Errors
export {
  DatabaseError,
  DatabaseConnectionError,
  DatabaseConstraintError,
  DatabaseAccessDeniedError,
  translatePostgresError,
} from "./errors";

// Schema (re-exported for Repository-layer consumers in a later task)
export * as schema from "./schema";
