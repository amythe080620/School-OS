import { z } from "zod";
import { requireAuth } from "../../../../modules/auth/guards/require-auth";
import {
  getOwnProfile,
  updateOwnProfile,
} from "../../../../modules/profile/services/profile-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../shared/response";

const updateProfileSchema = z.object({
  fullName: z.string().min(1, "Full name cannot be empty.").max(200).optional(),
});

/** GET /v1/profile — the caller's own profile (Task 1.9). */
export const GET = requireAuth(async (context) => {
  try {
    const profile = await getOwnProfile(context.userId);
    if (!profile) {
      return apiError("AUTH_ACCOUNT_NOT_FOUND", "Profile not found.");
    }
    return apiSuccess(profile);
  } catch (err) {
    return apiInternalError(err);
  }
});

/** PATCH /v1/profile — updates the caller's own profile only (Task 1.9 "Profile Update"). */
export const PATCH = requireAuth(async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = updateProfileSchema.safeParse(body);

    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        fields[String(issue.path[0])] = issue.message;
      }
      return apiError("VALIDATION_FAILED", "Invalid profile update.", fields);
    }

    await updateOwnProfile(context.userId, parsed.data);
    return apiSuccess({ updated: true });
  } catch (err) {
    return apiInternalError(err);
  }
});
