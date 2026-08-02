import { NextRequest } from "next/server";
import { passwordResetRequestSchema } from "@school-os/shared-validation";
import { requestPasswordReset } from "../../../../../../modules/auth/services/auth-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";
import { getClientEnv } from "@school-os/config";

/**
 * POST /v1/auth/password-reset/request — unauthenticated.
 * Always returns success regardless of account existence
 * (09_SECURITY_GUIDE.md Section 9's non-disclosure requirement for
 * password reset specifically).
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = passwordResetRequestSchema.safeParse(body);

    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "A valid email is required.");
    }

    const redirectTo = new URL("/reset-password", getClientEnv().NEXT_PUBLIC_APP_URL).toString();
    await requestPasswordReset(parsed.data.email, redirectTo);
    return apiSuccess({ sent: true });
  } catch (err) {
    return apiInternalError(err);
  }
}
