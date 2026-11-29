"use client";

import { useTheme } from "@/components/theme-provider";
import { IconMoon, IconSun } from "./icons";

/** Compact light/dark toggle for screens that have no app header (auth screens). */
export function AuthThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className="glass border-line text-ink-2 hover:text-ink flex h-10 w-10 items-center justify-center rounded-full border transition"
    >
      {isDark ? <IconSun size={18} /> : <IconMoon size={18} />}
    </button>
  );
}
