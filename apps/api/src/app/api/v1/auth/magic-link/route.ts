import { NextRequest } from "next/server";
import { magicLinkRequestSchema } from "@school-os/shared-validation";
import { requestMagicLink } from "../../../../../modules/auth/services/auth-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

/**
 * POST /v1/auth/magic-link — unauthenticated.
 * Always returns success regardless of whether the email is registered
 * (09_SECURITY_GUIDE.md Section 3's account-enumeration prevention) -
 * Supabase's own signInWithOtp already behaves this way by default.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = magicLinkRequestSchema.safeParse(body);

    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "A valid email is required.");
    }

    await requestMagicLink(parsed.data.email);
    return apiSuccess({ sent: true });
  } catch (err) {
    return apiInternalError(err);
  }
}
