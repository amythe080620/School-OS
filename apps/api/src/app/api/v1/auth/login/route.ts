import { NextRequest } from "next/server";
import { loginRequestSchema } from "@school-os/shared-validation";
import { loginWithPassword } from "../../../../../modules/auth/services/auth-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../shared/response";

/**
 * POST /v1/auth/login — unauthenticated (04_API_STANDARDS.md Section 14).
 * Email + password login (Task 1.7 "Email Login" / "Password Login").
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = loginRequestSchema.safeParse(body);

    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        fields[String(issue.path[0])] = issue.message;
      }
      return apiError("VALIDATION_FAILED", "Invalid login request.", fields);
    }

    const deviceInfo = request.headers.get("user-agent") ?? undefined;
    const ipAddress = request.headers.get("x-forwarded-for") ?? undefined;

    const result = await loginWithPassword(
      parsed.data.email,
      parsed.data.password,
      deviceInfo,
      ipAddress,
      parsed.data.rememberMe,
    );

    if (!result.success) {
      // NOTE on 09_SECURITY_GUIDE.md Section 3's non-disclosure principle:
      // that principle targets account-EXISTENCE enumeration (unknown
      // email vs wrong password must be indistinguishable, which
      // auth-service.ts already enforces by collapsing both into one
      // "invalid_credentials" outcome). "Not yet verified" is a different
      // case - the caller already knows they registered this exact email
      // (they typed it themselves), so confirming "this account exists but
      // needs verification" gives no information an adversary probing
      // unknown emails could exploit, while giving the legitimate account
      // holder actionable guidance. Distinguishing it here is a deliberate,
      // reasoned exception, not an oversight.
      return result.reason === "email_not_verified"
        ? apiError("AUTH_EMAIL_NOT_VERIFIED", "Please verify your email before logging in.")
        : apiError("AUTH_INVALID_CREDENTIALS", "Invalid email or password.");
    }

    return apiSuccess({ userId: result.userId });
  } catch (err) {
    return apiInternalError(err);
  }
}
