import { GlobalSearch } from "./global-search";
import { NotificationBell } from "./notification-bell";
import { UserMenu } from "./user-menu";
import { SchoolSwitcher } from "./school-switcher";
import { BranchSwitcher } from "./branch-switcher";
import { ThemeSwitcher } from "./theme-switcher";
import { LanguageSwitcher } from "./language-switcher";

/**
 * Global Header (Task 1.10) — visible at Expanded/Large tiers alongside
 * Sidebar; Mobile Header takes over at Compact tier instead. THERAY
 * frosted-glass top dock: sticky, blurred, hairline border.
 */
export function GlobalHeader() {
  return (
    <header
      aria-label="Global header"
      className="glass border-line sticky top-0 z-30 hidden h-14 shrink-0 items-center gap-3 border-b px-6 lg:flex xl:px-8"
    >
      <GlobalSearch />
      <div className="flex flex-1 items-center justify-end gap-2">
        <SchoolSwitcher />
        <BranchSwitcher />
        <LanguageSwitcher />
        <ThemeSwitcher />
        <NotificationBell />
        <span aria-hidden="true" className="bg-line mx-1 h-7 w-px" />
        <UserMenu />
      </div>
    </header>
  );
}
