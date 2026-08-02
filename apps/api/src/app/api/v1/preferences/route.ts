import { z } from "zod";
import { requireAuth } from "../../../../modules/auth/guards/require-auth";
import {
  getOwnPreferences,
  updateOwnPreferences,
} from "../../../../modules/profile/services/preferences-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../shared/response";

const updatePreferencesSchema = z.object({
  theme: z.enum(["light", "dark", "system"]).optional(),
  locale: z.string().min(2).max(10).optional(),
  emailNotificationsEnabled: z.boolean().optional(),
  whatsappNotificationsEnabled: z.boolean().optional(),
});

/** GET /v1/preferences — the caller's own preferences, defaulted if unset (Task 1.9). */
export const GET = requireAuth(async (context) => {
  try {
    const preferences = await getOwnPreferences(context.userId);
    return apiSuccess(preferences);
  } catch (err) {
    return apiInternalError(err);
  }
});

/** PATCH /v1/preferences — updates the caller's own preferences (theme, language, notifications). */
export const PATCH = requireAuth(async (context, request) => {
  try {
    const body = await request.json().catch(() => null);
    const parsed = updatePreferencesSchema.safeParse(body);

    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", "Invalid preferences update.");
    }

    await updateOwnPreferences(context.userId, parsed.data);
    return apiSuccess({ updated: true });
  } catch (err) {
    return apiInternalError(err);
  }
});
