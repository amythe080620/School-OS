import { loadServerEnv } from "../src/server";
import { loadClientEnv } from "../src/client";
import { getServerEnv, getClientEnv, __resetRuntimeConfigCacheForTests } from "../src/runtime";
import { getMonitoringConfig } from "../src/monitoring";

let failures = 0;

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`FAIL: ${message}`);
    failures++;
  } else {
    console.log(`PASS: ${message}`);
  }
}

// Test 1: completely empty env should throw with a clear, field-by-field message
try {
  loadServerEnv({});
  assert(false, "empty server env should have thrown");
} catch (err) {
  const message = (err as Error).message;
  assert(
    message.includes("SUPABASE_SERVICE_ROLE_KEY") && message.includes("DATABASE_URL"),
    "empty server env throws listing missing required fields",
  );
}

// Test 2: malformed value should throw a specific, field-labeled error
try {
  loadServerEnv({
    SUPABASE_SERVICE_ROLE_KEY: "test-key",
    DATABASE_URL: "postgres://test",
    LOG_LEVEL: "not-a-valid-level",
  });
  assert(false, "malformed LOG_LEVEL should have thrown");
} catch (err) {
  const message = (err as Error).message;
  assert(
    message.includes("LOG_LEVEL"),
    "malformed enum value produces a field-specific validation error",
  );
}

// Test 3: fully valid server env should succeed and return typed data with defaults applied
try {
  const env = loadServerEnv({
    SUPABASE_SERVICE_ROLE_KEY: "test-service-role-key",
    DATABASE_URL: "postgres://user:pass@localhost:5432/test",
  });
  assert(env.NODE_ENV === "development", "NODE_ENV defaults to development when unset");
  assert(env.LOG_LEVEL === "info", "LOG_LEVEL defaults to info when unset");
  assert(
    env.SUPABASE_STORAGE_BUCKET_NAME === "school-os-files",
    "SUPABASE_STORAGE_BUCKET_NAME defaults correctly when unset",
  );
} catch (err) {
  assert(false, `valid server env should not throw, but threw: ${(err as Error).message}`);
}

// Test 4: client env missing required var throws
try {
  loadClientEnv({});
  assert(false, "empty client env should have thrown");
} catch (err) {
  const message = (err as Error).message;
  assert(
    message.includes("NEXT_PUBLIC_SUPABASE_URL"),
    "empty client env throws listing missing NEXT_PUBLIC_ fields",
  );
}

// Test 5: valid client env succeeds
try {
  const env = loadClientEnv({
    NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-anon-key",
  });
  assert(env.NEXT_PUBLIC_APP_URL === "http://localhost:3000", "valid client env parses correctly");
} catch (err) {
  assert(false, `valid client env should not throw, but threw: ${(err as Error).message}`);
}

// Test 6: server env with Resend/WhatsApp entirely absent still succeeds
// (DEC-017/DEC-018 are optional in Phase 1 - Communication Module is Phase 4)
try {
  const env = loadServerEnv({
    SUPABASE_SERVICE_ROLE_KEY: "test-key",
    DATABASE_URL: "postgres://test",
  });
  assert(
    env.RESEND_API_KEY === undefined && env.WHATSAPP_CLOUD_API_TOKEN === undefined,
    "Resend/WhatsApp fields are undefined, not errors, when entirely absent",
  );
} catch (err) {
  assert(false, `absent optional fields should not throw, but threw: ${(err as Error).message}`);
}

// Test 7: server env with a malformed RESEND_FROM_EMAIL (present but invalid) still throws
try {
  loadServerEnv({
    SUPABASE_SERVICE_ROLE_KEY: "test-key",
    DATABASE_URL: "postgres://test",
    RESEND_API_KEY: "test-resend-key",
    RESEND_FROM_EMAIL: "not-a-valid-email",
  });
  assert(false, "malformed RESEND_FROM_EMAIL (when present) should have thrown");
} catch (err) {
  const message = (err as Error).message;
  assert(
    message.includes("RESEND_FROM_EMAIL"),
    "present-but-malformed optional field still produces a field-specific validation error",
  );
}

// Test 8: server env with valid Resend/WhatsApp values succeeds and returns them
try {
  const env = loadServerEnv({
    SUPABASE_SERVICE_ROLE_KEY: "test-key",
    DATABASE_URL: "postgres://test",
    RESEND_API_KEY: "test-resend-key",
    RESEND_FROM_EMAIL: "noreply@example.com",
    WHATSAPP_CLOUD_API_TOKEN: "test-token",
    WHATSAPP_CLOUD_API_PHONE_NUMBER_ID: "1234567890",
    WHATSAPP_CLOUD_API_VERIFY_TOKEN: "test-verify",
  });
  assert(
    env.RESEND_FROM_EMAIL === "noreply@example.com" &&
      env.WHATSAPP_CLOUD_API_TOKEN === "test-token",
    "valid, present Resend/WhatsApp values parse correctly",
  );
} catch (err) {
  assert(false, `valid optional fields should not throw, but threw: ${(err as Error).message}`);
}

// Test 9: runtime getServerEnv() memoizes - two calls return the same object reference
{
  __resetRuntimeConfigCacheForTests();
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test-key";
  process.env.DATABASE_URL = "postgres://test";
  const first = getServerEnv();
  const second = getServerEnv();
  assert(first === second, "getServerEnv() returns the same memoized object on repeated calls");
}

// Test 10: runtime getClientEnv() memoizes
{
  __resetRuntimeConfigCacheForTests();
  process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";
  const first = getClientEnv();
  const second = getClientEnv();
  assert(first === second, "getClientEnv() returns the same memoized object on repeated calls");
}

// Test 11: monitoring config reflects no-vendor-selected status honestly (DEC-019)
{
  __resetRuntimeConfigCacheForTests();
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test-key";
  process.env.DATABASE_URL = "postgres://test";
  process.env.LOG_LEVEL = "warn";
  const monitoring = getMonitoringConfig();
  assert(
    monitoring.vendorConfigured === false,
    "monitoring config reports no vendor configured (DEC-019 OPEN)",
  );
  assert(monitoring.logLevel === "warn", "monitoring config reflects the configured LOG_LEVEL");
}

console.log(`\n${failures === 0 ? "ALL TESTS PASSED" : `${failures} TEST(S) FAILED`}`);
process.exit(failures === 0 ? 0 : 1);
