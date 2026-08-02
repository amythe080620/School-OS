"use client";

import { useState, useEffect } from "react";
import { createProfileApiClient } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";

/**
 * Language Switcher (Task 1.10, 05_UI_UX_DESIGN_SYSTEM.md Section 39:
 * Hindi/English/future languages). Compact header control persisting the
 * same locale preference Task 1.9's Preferences screen manages - this
 * changes the STORED preference; full UI-content translation (rendering
 * screens in the selected language) is a larger future undertaking this
 * component does not claim to solve, consistent with Task 1.9's own
 * scoping of the Preferences screen's language selector.
 */
export function LanguageSwitcher() {
  const [client] = useState(() => createProfileApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [locale, setLocale] = useState("en");

  useEffect(() => {
    let cancelled = false;
    client
      .getPreferences()
      .then((prefs) => {
        if (!cancelled) setLocale(prefs.locale);
      })
      .catch(() => {
        // Not authenticated yet, or preferences unavailable - default
        // "en" stands, consistent with the Preferences service's own
        // DEFAULT_PREFERENCES fallback (Task 1.9).
      });
    return () => {
      cancelled = true;
    };
  }, [client]);

  async function handleChange(next: string) {
    setLocale(next);
    try {
      await client.updatePreferences({ locale: next });
    } catch {
      // Same non-critical persist-failure handling as ThemeSwitcher.
    }
  }

  return (
    <label className="flex items-center gap-1">
      <span className="sr-only">Language</span>
      <select
        value={locale}
        onChange={(e) => void handleChange(e.target.value)}
        aria-label="Language"
        className="min-h-11 rounded-md border border-neutral-200 bg-white px-2 text-sm text-neutral-700"
      >
        <option value="en">EN</option>
        <option value="hi">हि</option>
      </select>
    </label>
  );
}
