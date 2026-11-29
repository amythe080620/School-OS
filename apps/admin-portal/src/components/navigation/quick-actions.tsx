import type { ReactNode } from "react";
import Link from "next/link";

/**
 * Quick Actions (Task 1.10) - a small set of prominent action shortcuts,
 * generic over an actions list. Renders nothing for an empty set rather
 * than a misleading placeholder.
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
          className="bg-brand-gradient shadow-glow flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110"
        >
          {action.icon}
          {action.label}
        </Link>
      ))}
    </div>
  );
}
