import type { ReactNode } from "react";
import Link from "next/link";

/**
 * Quick Actions (Task 1.10, both Mobile and Dashboard Shell contexts -
 * one shared component, not two, since the requirement is identical:
 * a small set of prominent action shortcuts). Generic over an actions
 * list rather than hardcoding business actions ("Add Student," "Mark
 * Attendance," etc.) - none of those modules exist yet
 * ("Do NOT implement business widgets"). Defaults to an empty set,
 * rendering nothing rather than a misleading placeholder.
 */
export interface QuickAction {
  label: string;
  href: string;
  icon?: ReactNode;
}

export function QuickActions({ actions = [] }: { actions?: QuickAction[] }) {
  if (actions.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Quick actions">
      {actions.map((action) => (
        <Link
          key={action.href}
          href={action.href}
          className="flex min-h-11 items-center gap-2 rounded-md bg-neutral-900 px-4 py-2 text-sm text-white"
        >
          {action.icon}
          {action.label}
        </Link>
      ))}
    </div>
  );
}
