"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

/**
 * Theme Provider (Task 1.9, 05_UI_UX_DESIGN_SYSTEM.md Section 38).
 *
 * Applies the resolved theme as a data-theme attribute on <html>, which
 * globals.css's [data-theme="dark"] selector keys on. "system" resolves
 * via prefers-color-scheme and stays in sync if the OS preference changes
 * mid-session (Section 38: "respects system-level theme preference as the
 * sensible default").
 *
 * Deliberately a separate, standalone Context from AuthProvider's - theme
 * needs to apply before any authenticated data is available (e.g., on the
 * Login screen itself, for an unauthenticated visitor with only a system
 * preference), so it cannot depend on useAuth()'s authenticated-only
 * PreferencesData. PreferencesForm (the screen that lets a logged-in user
 * change and persist their theme choice) calls both: useTheme().setTheme
 * for the immediate visual update, and the Profile API client to persist
 * it server-side.
 */

type Theme = "light" | "dark" | "system";

interface ThemeContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({
  initialTheme = "system",
  children,
}: {
  initialTheme?: Theme;
  children: ReactNode;
}) {
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    const root = document.documentElement;

    function applyResolvedTheme() {
      const resolved =
        theme === "system"
          ? window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light"
          : theme;
      root.setAttribute("data-theme", resolved);
    }

    applyResolvedTheme();

    if (theme === "system") {
      const media = window.matchMedia("(prefers-color-scheme: dark)");
      media.addEventListener("change", applyResolvedTheme);
      return () => media.removeEventListener("change", applyResolvedTheme);
    }
    return undefined;
  }, [theme]);

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme() must be used within a ThemeProvider.");
  }
  return ctx;
}
