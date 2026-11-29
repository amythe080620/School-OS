"use client";

import { useState } from "react";
import { createProfileApiClient } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { useTheme } from "@/components/theme-provider";
import { cn } from "@/lib/utils";
import { IconLaptop, IconMoon, IconSun, type IconComponent } from "@/components/ui/icons";
import type { Theme } from "@/lib/theme";

/**
 * Theme Switcher (Task 1.10) - THERAY segmented Light / Dark / Auto
 * control. Reuses useTheme() and the Preferences API rather than a second
 * theme mechanism; the full Theme selection UI remains on the Preferences
 * screen (Task 1.9).
 */
const OPTIONS: Array<{ value: Theme; label: string; icon: IconComponent }> = [
  { value: "light", label: "Light", icon: IconSun },
  { value: "dark", label: "Dark", icon: IconMoon },
  { value: "system", label: "Auto", icon: IconLaptop },
];

export function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();
  const [client] = useState(() => createProfileApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));

  async function choose(next: Theme) {
    setTheme(next);
    try {
      await client.updatePreferences({ theme: next });
    } catch {
      // Non-critical: the visual theme already applied locally (and is
      // remembered on this device); a failed persist only affects other
      // devices.
    }
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className="border-line bg-surface-2 flex items-center gap-0.5 rounded-lg border p-0.5"
    >
      {OPTIONS.map((option) => {
        const Icon = option.icon;
        const active = theme === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`${option.label} theme`}
            title={`${option.label} theme`}
            onClick={() => void choose(option.value)}
            className={cn(
              "flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-semibold transition-all duration-150",
              active
                ? "bg-surface text-ink shadow-card ring-line dark:bg-surface-3 ring-1"
                : "text-ink-3 hover:text-ink",
            )}
          >
            <Icon size={15} className={active ? "text-brand-ink" : undefined} />
            {!compact && <span className="hidden xl:inline">{option.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
