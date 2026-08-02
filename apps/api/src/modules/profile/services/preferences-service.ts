import { eq } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";
import { recordAuthAuditEntry } from "../../auth/audit";

/**
 * Preferences Service (Task 1.9).
 *
 * Same own-user-only boundary as profile-service.ts: every function
 * takes the caller's own userId, no client-supplied target.
 * getOwnPreferences returns a sensible default row (rather than null)
 * when none exists yet - a user's first visit to a preferences screen
 * should show the system defaults, not an error or an empty state
 * requiring an extra "create my preferences" step
 * (05_UI_UX_DESIGN_SYSTEM.md Section 29's Empty State philosophy: an
 * empty state is used only when there is genuinely nothing to show, not
 * as a stand-in for "not yet initialized" when a sensible default exists).
 */

export interface PreferencesData {
  theme: "light" | "dark" | "system";
  locale: string;
  emailNotificationsEnabled: boolean;
  whatsappNotificationsEnabled: boolean;
}

const DEFAULT_PREFERENCES: PreferencesData = {
  theme: "system",
  locale: "en",
  emailNotificationsEnabled: true,
  whatsappNotificationsEnabled: false,
};

export async function getOwnPreferences(userId: string): Promise<PreferencesData> {
  const db = getDatabaseClient();
  const [row] = await db
    .select({
      theme: schema.userPreference.theme,
      locale: schema.userPreference.locale,
      emailNotificationsEnabled: schema.userPreference.emailNotificationsEnabled,
      whatsappNotificationsEnabled: schema.userPreference.whatsappNotificationsEnabled,
    })
    .from(schema.userPreference)
    .where(eq(schema.userPreference.userId, userId))
    .limit(1);

  return row ?? DEFAULT_PREFERENCES;
}

export interface UpdatePreferencesInput {
  theme?: "light" | "dark" | "system" | undefined;
  locale?: string | undefined;
  emailNotificationsEnabled?: boolean | undefined;
  whatsappNotificationsEnabled?: boolean | undefined;
}

/** Upserts - a user's first preference change creates their row; subsequent changes update it. */
export async function updateOwnPreferences(
  userId: string,
  input: UpdatePreferencesInput,
): Promise<void> {
  const db = getDatabaseClient();

  await db
    .insert(schema.userPreference)
    .values({ userId, ...DEFAULT_PREFERENCES, ...input })
    .onConflictDoUpdate({
      target: schema.userPreference.userId,
      set: { ...input, updatedAt: new Date() },
    });

  await recordAuthAuditEntry({
    action: "preferences_updated",
    actorUserId: userId,
    metadata: { fields: Object.keys(input) },
  });
}
