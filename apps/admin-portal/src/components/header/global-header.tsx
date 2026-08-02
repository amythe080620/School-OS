import { GlobalSearch } from "./global-search";
import { NotificationBell } from "./notification-bell";
import { UserMenu } from "./user-menu";
import { SchoolSwitcher } from "./school-switcher";
import { BranchSwitcher } from "./branch-switcher";
import { ThemeSwitcher } from "./theme-switcher";
import { LanguageSwitcher } from "./language-switcher";

/**
 * Global Header (Task 1.10) — visible at Expanded/Large tiers alongside
 * Sidebar; Mobile Header (navigation/mobile-header.tsx) takes over at
 * Compact tier instead, per the same tier-exclusivity principle already
 * established for Sidebar vs. Bottom Navigation.
 */
export function GlobalHeader() {
  return (
    <header
      aria-label="Global header"
      className="hidden items-center gap-4 border-b border-neutral-200 bg-white px-6 py-3 lg:flex"
    >
      <GlobalSearch />
      <div className="flex flex-1 items-center justify-end gap-2">
        <SchoolSwitcher />
        <BranchSwitcher />
        <LanguageSwitcher />
        <ThemeSwitcher />
        <NotificationBell />
        <UserMenu />
      </div>
    </header>
  );
}
