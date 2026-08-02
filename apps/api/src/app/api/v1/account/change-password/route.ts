import { z } from "zod";
import { requireAuth } from "../../../../../modules/auth/guards/require-auth";
import { changeOwnPassword } from "../../../../../modules/profile/services/account-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

/** Same 12-character minimum already fixed in 09_SECURITY_GUIDE.md Section 9 - never redefined here. */
const changePasswordSchema = z.object({
  newPassword: z.string().min(12, "Password must be at least 12 characters."),
});

/**
 * POST /v1/account/change-password — protected (requireAuth). Distinct
 * from /v1/auth/password-reset/confirm (Task 1.7) - see
 * account-service.ts's docblock for why these are separate endpoints
 * rather than one parameterized flow.
 */
export const POST = requireAuth(async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = changePasswordSchema.safeParse(body);

    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid password.", {
        newPassword: parsed.error.issues[0]?.message ?? "Invalid password.",
      });
    }

    const result = await changeOwnPassword(context.userId, parsed.data.newPassword);

    if (!result.success) {
      return apiError("VALIDATION_FAILED", result.message);
    }

    return apiSuccess({ changed: true });
  } catch (err) {
    return apiInternalError(err);
  }
});
