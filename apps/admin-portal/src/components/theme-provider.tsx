"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { THEME_STORAGE_KEY, isTheme, type ResolvedTheme, type Theme } from "@/lib/theme";

/**
 * Theme Provider (Task 1.9, 05_UI_UX_DESIGN_SYSTEM.md Section 38).
 *
 * Applies the resolved theme as a data-theme attribute on <html>, which
 * globals.css keys every light/dark token on. "system" resolves via
 * prefers-color-scheme and stays in sync if the OS preference changes
 * mid-session.
 *
 * The choice is also remembered on this device (localStorage) so the
 * pre-paint script in app/layout.tsx can apply it before hydration - no
 * light-theme flash for dark-mode users. The Preferences screen and the
 * header ThemeSwitcher additionally persist it server-side via the
 * Profile API, exactly as before.
 */

interface ThemeContextValue {
  theme: Theme;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function systemPrefersDark(): boolean {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function ThemeProvider({
  initialTheme = "system",
  children,
}: {
  initialTheme?: Theme;
  children: ReactNode;
}) {
  const [theme, setThemeState] = useState<Theme>(initialTheme);
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("light");

  // Adopt the device-stored choice once on mount (deferred, matching the
  // codebase's react-hooks/set-state-in-effect convention).
  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(THEME_STORAGE_KEY);
    } catch {
      // Storage unavailable (private mode) - keep the initial theme.
    }
    if (isTheme(stored)) {
      const next = stored;
      Promise.resolve().then(() => setThemeState(next));
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;

    function applyResolvedTheme() {
      const resolved: ResolvedTheme =
        theme === "system" ? (systemPrefersDark() ? "dark" : "light") : theme;
      root.setAttribute("data-theme", resolved);
      setResolvedTheme(resolved);
    }

    applyResolvedTheme();

    if (theme === "system") {
      const media = window.matchMedia("(prefers-color-scheme: dark)");
      media.addEventListener("change", applyResolvedTheme);
      return () => media.removeEventListener("change", applyResolvedTheme);
    }
    return undefined;
  }, [theme]);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Non-critical: the theme still applies for this session.
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme() must be used within a ThemeProvider.");
  }
  return ctx;
}
