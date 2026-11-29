"use client";

import { useState, useEffect } from "react";
import { createProfileApiClient } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { IconGlobe } from "@/components/ui/icons";

/**
 * Language Switcher (Task 1.10, 05_UI_UX_DESIGN_SYSTEM.md Section 39).
 * Persists the same locale preference the Preferences screen manages -
 * this changes the STORED preference; full UI translation is a future
 * undertaking this component does not claim to solve.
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
        // Not authenticated yet, or preferences unavailable - "en" stands.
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
    <label className="relative flex items-center">
      <span className="sr-only">Language</span>
      <IconGlobe size={15} className="text-ink-3 pointer-events-none absolute left-2.5" />
      <select
        value={locale}
        onChange={(e) => void handleChange(e.target.value)}
        aria-label="Language"
        className="border-line bg-surface-2 text-ink-2 hover:border-line-strong hover:text-ink focus-visible:ring-brand/15 h-10 cursor-pointer appearance-none rounded-xl border py-0 pr-3 pl-8 text-xs font-bold transition focus-visible:ring-4 focus-visible:outline-none"
      >
        <option value="en">EN</option>
        <option value="hi">हि</option>
      </select>
    </label>
  );
}
