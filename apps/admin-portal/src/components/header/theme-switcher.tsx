"use client";

import { useTheme } from "@/components/theme-provider";
import { createProfileApiClient } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { useState } from "react";

/**
 * Theme Switcher (Task 1.10). Compact header control - reuses Task 1.9's
 * useTheme() hook and Preferences API rather than a second theme
 * mechanism. The full Theme selection UI (with explanation text) remains
 * on the Preferences screen (Task 1.9); this is a quick-access cycle
 * button for the common case, consistent with header controls generally
 * being shortcuts to a fuller settings screen (Profile Shortcut is the
 * same pattern).
 */
export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const [client] = useState(() => createProfileApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));

  const nextTheme = { light: "dark", dark: "system", system: "light" } as const;
  const icon = { light: "☀️", dark: "🌙", system: "🖥️" }[theme];

  async function cycleTheme() {
    const next = nextTheme[theme];
    setTheme(next);
    try {
      await client.updatePreferences({ theme: next });
    } catch {
      // Non-critical: the visual theme already applied locally via
      // setTheme above; a failed persist just means it reverts to the
      // last-saved preference on next load, not a broken UI now.
    }
  }

  return (
    <button
      type="button"
      onClick={() => void cycleTheme()}
      aria-label={`Switch theme (currently ${theme})`}
      className="min-h-11 min-w-11 rounded-md text-neutral-600 hover:bg-neutral-100"
    >
      <span aria-hidden="true">{icon}</span>
    </button>
  );
}
