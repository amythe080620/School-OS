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
    <section className="border-line bg-surface shadow-card rounded-3xl border p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-ink-3 text-[11px] font-bold tracking-[0.12em] uppercase">
          Quick launch
        </h2>
        <span className="text-brand-ink text-xs font-semibold">Most used</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {allowed.map((launch, i) => {
          const Icon = launch.icon;
          const featured = i === 0;
          return (
            <Link
              key={launch.href}
              href={launch.href}
              className={cn(
                "group flex min-h-[112px] flex-col justify-between rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5",
                featured
                  ? "bg-brand-gradient shadow-glow border-transparent text-white hover:brightness-110"
                  : "border-line bg-surface-2 hover:border-brand/35 hover:shadow-lift",
              )}
            >
              <Icon
                size={22}
                className={
                  featured ? "text-white" : "text-ink-3 group-hover:text-brand-ink transition"
                }
              />
              <div>
                <p className={cn("text-sm font-bold", featured ? "text-white" : "text-ink")}>
                  {launch.label}
                </p>
                <p className={cn("text-xs", featured ? "text-white/80" : "text-ink-3")}>
                  {launch.sub}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
