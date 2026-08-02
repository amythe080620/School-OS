import { NextResponse } from "next/server";
import { translatePostgresError, DatabaseError } from "@school-os/database";

/**
 * Standard Success/Error Response Format (04_API_STANDARDS.md Sections 8-9).
 * Every Route Handler in apps/api returns through these helpers - never a
 * raw NextResponse.json() built ad hoc, so the envelope shape is identical
 * across every endpoint regardless of which engineer or AI assistant wrote
 * it (04_API_STANDARDS.md Section 1's "predictable over clever" principle).
 */

export interface ApiSuccessBody<T> {
  success: true;
  data: T;
}

export interface ApiErrorBody {
  success: false;
  error: {
    code: string;
    message: string;
    fields?: Record<string, string>;
  };
}

export function apiSuccess<T>(data: T, status = 200): NextResponse<ApiSuccessBody<T>> {
  return NextResponse.json({ success: true, data }, { status });
}

/**
 * Every error code used across the auth module is enumerated here
 * (04_API_STANDARDS.md Section 30: stable, machine-readable, namespaced).
 * "AUTH_" prefix identifies this module as the origin at a glance.
 */
export type ApiErrorCode =
  | "AUTH_INVALID_CREDENTIALS"
  | "AUTH_UNAUTHENTICATED"
  | "AUTH_SESSION_EXPIRED"
  | "AUTH_TENANT_UNRESOLVED"
  | "AUTH_ACCOUNT_NOT_FOUND"
  | "AUTH_EMAIL_NOT_VERIFIED"
  | "AUTH_RATE_LIMITED"
  | "AUTHZ_PERMISSION_DENIED"
  | "RESOURCE_NOT_FOUND"
  | "VALIDATION_FAILED"
  | "INTERNAL_ERROR";

const STATUS_BY_CODE: Record<ApiErrorCode, number> = {
  AUTH_INVALID_CREDENTIALS: 401,
  AUTH_UNAUTHENTICATED: 401,
  AUTH_SESSION_EXPIRED: 401,
  AUTH_TENANT_UNRESOLVED: 403,
  AUTH_ACCOUNT_NOT_FOUND: 404,
  AUTH_EMAIL_NOT_VERIFIED: 403,
  AUTH_RATE_LIMITED: 429,
  AUTHZ_PERMISSION_DENIED: 403,
  RESOURCE_NOT_FOUND: 404,
  VALIDATION_FAILED: 400,
  INTERNAL_ERROR: 500,
};

export function apiError(
  code: ApiErrorCode,
  message: string,
  fields?: Record<string, string>,
): NextResponse<ApiErrorBody> {
  return NextResponse.json(
    {
      success: false,
      error: fields ? { code, message, fields } : { code, message },
    },
    { status: STATUS_BY_CODE[code] },
  );
}

/**
 * Uniform, non-disclosing wrapper for unexpected failures
 * (09_SECURITY_GUIDE.md Section 3's non-disclosure principle,
 * 04_API_STANDARDS.md Section 7: never leak internal detail). Database
 * errors are translated through packages/database's own error types first
 * so a constraint violation and a connection failure are distinguishable
 * internally (for logging) without ever exposing that distinction to the
 * caller.
 */
export function apiInternalError(err: unknown): NextResponse<ApiErrorBody> {
  const translated = err instanceof DatabaseError ? err : translatePostgresError(err);
  console.error(
    "[apps/api] Internal error:",
    translated.name,
    translated.message,
    translated.cause,
  );
  return apiError("INTERNAL_ERROR", "An unexpected error occurred. Please try again.");
}
