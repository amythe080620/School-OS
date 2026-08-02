import { NextRequest } from "next/server";
import { passwordResetConfirmSchema } from "@school-os/shared-validation";
import { completePasswordReset } from "../../../../../../modules/auth/services/auth-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

/**
 * POST /v1/auth/password-reset/confirm — requires the short-lived
 * recovery session Supabase establishes when the user follows their
 * emailed reset link (not a full authenticated session via requireAuth -
 * that guard expects a normal login session, which does not exist yet at
 * this point in the reset flow).
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = passwordResetConfirmSchema.safeParse(body);

    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        fields[String(issue.path[0])] = issue.message;
      }
      return apiError("VALIDATION_FAILED", "Invalid password reset request.", fields);
    }

    const success = await completePasswordReset(parsed.data.newPassword);

    if (!success) {
      return apiError(
        "AUTH_SESSION_EXPIRED",
        "This password reset link has expired or already been used. Request a new one.",
      );
    }

    return apiSuccess({ reset: true });
  } catch (err) {
    return apiInternalError(err);
  }
}
