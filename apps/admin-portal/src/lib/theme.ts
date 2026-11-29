/**
 * Shared theme constants - kept out of the "use client" ThemeProvider
 * module so the server-rendered root layout can read the real values
 * (a server component importing from a client module only receives
 * client references, not plain constants).
 */
export type Theme = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "school-os:theme";

export function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark" || value === "system";
}
