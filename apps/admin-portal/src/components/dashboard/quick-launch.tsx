"use client";

import Link from "next/link";
import { useAuth } from "@school-os/api-client";
import { cn } from "@/lib/utils";
import {
  IconChart,
  IconClipboardCheck,
  IconFileText,
  IconGraduation,
  IconMegaphone,
  IconNotebook,
  IconPresentation,
  IconReceipt,
  type IconComponent,
} from "@/components/ui/icons";

/**
 * Quick Launch (THERAY "Fast Counter Keys") - one-tap shortcuts to the
 * most common daily actions, filtered to what the signed-in user is
 * actually permitted to do (same rule as useHasPermission).
 */
interface Launch {
  label: string;
  sub: string;
  href: string;
  icon: IconComponent;
  permission: string;
}

const LAUNCHES: Launch[] = [
  {
    label: "New admission",
    sub: "Admit a student",
    href: "/students/new",
    icon: IconGraduation,
    permission: "student:create",
  },
  {
    label: "Mark attendance",
    sub: "Today's register",
    href: "/attendance/mark",
    icon: IconClipboardCheck,
    permission: "attendance:create",
  },
  {
    label: "Create exam",
    sub: "Schedule & marks",
    href: "/exams/new",
    icon: IconFileText,
    permission: "exam:create",
  },
  {
    label: "Assign homework",
    sub: "Per section",
    href: "/homework/new",
    icon: IconNotebook,
    permission: "homework:create",
  },
  {
    label: "Announcement",
    sub: "Notify roles",
    href: "/announcements/new",
    icon: IconMegaphone,
    permission: "announcement:create",
  },
  {
    label: "Fees & invoices",
    sub: "Collect payments",
    href: "/finance/invoices",
    icon: IconReceipt,
    permission: "fee:read",
  },
  {
    label: "Add teacher",
    sub: "Staff onboarding",
    href: "/teachers/new",
    icon: IconPresentation,
    permission: "teacher:create",
  },
  {
    label: "Reports",
    sub: "Insights & exports",
    href: "/reports",
    icon: IconChart,
    permission: "report:read",
  },
];

export function QuickLaunch() {
  const { state } = useAuth();
  if (state.status !== "authenticated") return null;

  const allowed = LAUNCHES.filter(
    (l) => state.session.isSuperAdmin || state.permissions.has(l.permission),
  ).slice(0, 6);

  if (allowed.length === 0) return null;

  return (
    <section className="border-line bg-surface shadow-card rounded-2xl border p-4">
      <h2 className="text-ink mb-3 text-sm font-semibold">Quick actions</h2>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
        {allowed.map((launch) => {
          const Icon = launch.icon;
          return (
            <Link
              key={launch.href}
              href={launch.href}
              className={cn(
                "group border-line bg-surface-2 flex items-center gap-2.5 rounded-xl border p-2.5 transition-colors duration-200",
                "hover:border-line-strong hover:bg-surface-3",
              )}
            >
              <span className="bg-brand-soft text-brand-ink flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                <Icon size={16} />
              </span>
              <span className="min-w-0">
                <span className="text-ink block truncate text-[13px] font-semibold">
                  {launch.label}
                </span>
                <span className="text-ink-3 block truncate text-[11.5px]">{launch.sub}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
