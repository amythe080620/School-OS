import type {
  LoginRequest,
  MagicLinkRequest,
  PasswordResetRequest,
  PasswordResetConfirmRequest,
} from "@school-os/shared-validation";

/**
 * Auth API client.
 *
 * The only sanctioned way any Portal app calls apps/api's auth endpoints
 * (04_API_STANDARDS.md Section 1: "one contract, many clients" - every
 * Portal calls the exact same functions here, never a raw fetch()
 * scattered through component code, per 06_DEVELOPMENT_RULES.md
 * Section 10's Frontend Development Rules).
 *
 * apiBaseUrl is passed by the caller (from NEXT_PUBLIC_APP_URL or a
 * dedicated API URL variable) rather than hardcoded, since apps/api may be
 * deployed to a different origin than the Portal consuming it
 * (08_DEPLOYMENT_GUIDE.md's environment-per-deployment model).
 */

export interface ApiClientErrorShape {
  code: string;
  message: string;
  fields?: Record<string, string>;
}

export class ApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

async function postJson<TResponse>(url: string, body: unknown): Promise<TResponse> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include", // sends/receives the httpOnly Supabase session cookie
    body: JSON.stringify(body),
  });

  const json = await response.json();

  if (!response.ok || !json.success) {
    const error: ApiClientErrorShape = json.error ?? {
      code: "INTERNAL_ERROR",
      message: "Request failed.",
    };
    throw new ApiClientError(error.code, error.message, error.fields);
  }

  return json.data as TResponse;
}

async function getJson<TResponse>(url: string): Promise<TResponse> {
  const response = await fetch(url, { method: "GET", credentials: "include" });
  const json = await response.json();

  if (!response.ok || !json.success) {
    const error: ApiClientErrorShape = json.error ?? {
      code: "INTERNAL_ERROR",
      message: "Request failed.",
    };
    throw new ApiClientError(error.code, error.message, error.fields);
  }

  return json.data as TResponse;
}

export interface SessionInfo {
  userId: string;
  userEmail: string;
  schoolId: string | null;
  branchId: string | null;
  isSuperAdmin: boolean;
}

export function createAuthApiClient(apiBaseUrl: string) {
  return {
    login: (data: LoginRequest) =>
      postJson<{ userId: string }>(`${apiBaseUrl}/api/v1/auth/login`, data),

    logout: () => postJson<{ loggedOut: true }>(`${apiBaseUrl}/api/v1/auth/logout`, {}),

    requestMagicLink: (data: MagicLinkRequest) =>
      postJson<{ sent: true }>(`${apiBaseUrl}/api/v1/auth/magic-link`, data),

    requestPasswordReset: (data: PasswordResetRequest) =>
      postJson<{ sent: true }>(`${apiBaseUrl}/api/v1/auth/password-reset/request`, data),

    confirmPasswordReset: (data: PasswordResetConfirmRequest) =>
      postJson<{ reset: true }>(`${apiBaseUrl}/api/v1/auth/password-reset/confirm`, data),

    refreshSession: () =>
      postJson<{ refreshed: true; expiresAt?: number }>(`${apiBaseUrl}/api/v1/auth/refresh`, {}),

    getSession: () => getJson<SessionInfo>(`${apiBaseUrl}/api/v1/auth/session`),
  };
}

export type AuthApiClient = ReturnType<typeof createAuthApiClient>;
