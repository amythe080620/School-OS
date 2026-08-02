import { pgTable, uuid, text, boolean, timestamp, pgEnum, index } from "drizzle-orm/pg-core";
import { userAccount } from "./identity";

/**
 * User Preferences (Task 1.9) — NOT an entity named in
 * 03_DATABASE_ARCHITECTURE.md Section 3. Added per Task 1.9's explicit
 * request, modeled as a 1:1 extension of user_account (mirroring the
 * school_settings <-> school 1:1 pattern already established in
 * schema/platform.ts) rather than adding columns directly to
 * user_account - preferences are a distinct, independently-growing
 * concern (notification channels expand as Communication Module features
 * are built in Phase 4) that would otherwise force repeated ALTER TABLE
 * migrations on the core identity table.
 *
 * Supports 05_UI_UX_DESIGN_SYSTEM.md Section 38 (Dark Mode - "first-class,
 * fully supported theme") and Section 39 (Internationalization -
 * Hindi/English/future languages) by persisting the user's explicit
 * choice server-side, consistent with that section's "respects
 * system-level theme preference as the sensible default" - system is the
 * default, not the only option.
 */
export const themePreferenceEnum = pgEnum("theme_preference", ["light", "dark", "system"]);

export const userPreference = pgTable(
  "user_preference",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .unique()
      .references(() => userAccount.id, { onDelete: "cascade" }),

    theme: themePreferenceEnum("theme").notNull().default("system"),
    locale: text("locale").notNull().default("en"),
    emailNotificationsEnabled: boolean("email_notifications_enabled").notNull().default(true),
    // WhatsApp notification preference exists as a column now (DEC-018,
    // LOCKED) even though the Communication Module that would actually
    // send anything is Phase 4 - the preference is meaningful to capture
    // and display today (a user can express intent), the delivery
    // mechanism catches up later, consistent with how DEC-017/018's own
    // env vars are optional-but-declared ahead of the feature that
    // consumes them (Task 1.4).
    whatsappNotificationsEnabled: boolean("whatsapp_notifications_enabled")
      .notNull()
      .default(false),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("user_preference_user_id_idx").on(table.userId)],
).enableRLS();
