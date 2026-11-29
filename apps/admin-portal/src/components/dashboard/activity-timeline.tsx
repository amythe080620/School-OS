"use client";

import { useState, useEffect } from "react";
import { createProfileApiClient, type ActivityItem } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { SkeletonStack } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import {
  IconActivity,
  IconBook,
  IconBuilding,
  IconCalendar,
  IconClipboardCheck,
  IconFileText,
  IconGraduation,
  IconGrid,
  IconKey,
  IconLayers,
  IconLogIn,
  IconLogOut,
  IconMegaphone,
  IconMonitor,
  IconNotebook,
  IconPresentation,
  IconReceipt,
  IconRupee,
  IconSchool,
  IconShield,
  IconSliders,
  IconUser,
  IconUsers,
  IconWallet,
  type IconComponent,
} from "@/components/ui/icons";

/**
 * Activity Timeline (Task 1.10). Real data from audit_log_entry via
 * GET /v1/activity - a read-only view of auth/profile/RBAC events.
 */
const ACTIONS: Record<string, { label: string; icon: IconComponent }> = {
  login_success: { label: "Signed in", icon: IconLogIn },
  logout: { label: "Signed out", icon: IconLogOut },
  profile_updated: { label: "Updated profile", icon: IconUser },
  avatar_updated: { label: "Updated profile picture", icon: IconUser },
  password_changed: { label: "Changed password", icon: IconKey },
  preferences_updated: { label: "Updated preferences", icon: IconSliders },
  session_terminated: { label: "Ended a session", icon: IconMonitor },
  email_verified: { label: "Verified email", icon: IconShield },
  role_assigned: { label: "Role assigned", icon: IconShield },
  role_revoked: { label: "Role revoked", icon: IconShield },
  student_admitted: { label: "Student admitted", icon: IconGraduation },
  homework_assigned: { label: "Homework assigned", icon: IconNotebook },
  exam_results_recorded: { label: "Exam results recorded", icon: IconFileText },
  parent_student_relationship_added: { label: "Parent linked to student", icon: IconUsers },
  user_invited: { label: "User invited", icon: IconShield },
};

/** Module icon by the action's entity prefix (audit actions are "<entity>_<verb>"). */
const PREFIX_ICONS: Array<[string, IconComponent]> = [
  ["academic_session", IconCalendar],
  ["attendance", IconClipboardCheck],
  ["announcement", IconMegaphone],
  ["fee", IconWallet],
  ["invoice", IconReceipt],
  ["payment", IconRupee],
  ["student", IconGraduation],
  ["teacher", IconPresentation],
  ["parent", IconUsers],
  ["exam", IconFileText],
  ["homework", IconNotebook],
  ["school", IconSchool],
  ["branch", IconBuilding],
  ["class", IconLayers],
  ["section", IconGrid],
  ["subject", IconBook],
  ["user", IconShield],
  ["permission", IconShield],
];

/** "payment_recorded" -> "Payment recorded", with the module's icon. */
function describeAction(action: string): { label: string; icon: IconComponent } {
  const known = ACTIONS[action];
  if (known) return known;
  const words = action.replace(/_/g, " ");
  const label = words.charAt(0).toUpperCase() + words.slice(1);
  const icon = PREFIX_ICONS.find(([prefix]) => action.startsWith(prefix))?.[1] ?? IconActivity;
  return { label, icon };
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const hrs = Math.round(min / 60);
  if (hrs < 24) return `${hrs} hr${hrs > 1 ? "s" : ""} ago`;
  const days = Math.round(hrs / 24);
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;
  return new Date(iso).toLocaleDateString();
}

export function ActivityTimeline({
  limit = 6,
  variant = "timeline",
}: {
  limit?: number;
  /** "timeline": vertical rail (narrow columns); "grid": two-column tiles (wide columns). */
  variant?: "timeline" | "grid";
}) {
  const [client] = useState(() => createProfileApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [items, setItems] = useState<ActivityItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    client
      .getActivity()
      .then((data) => {
        if (!cancelled) setItems(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load activity.");
      });
    return () => {
      cancelled = true;
    };
  }, [client]);

  if (error) {
    return (
      <p role="alert" className="bg-danger-soft text-danger rounded-xl p-3 text-sm">
        {error}
      </p>
    );
  }

  if (items === null) {
    return <SkeletonStack count={4} />;
  }

  if (items.length === 0) {
    return <EmptyState icon={<IconActivity size={24} />} title="No recent activity" />;
  }

  if (variant === "grid") {
    return (
      <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {items.slice(0, limit).map((item) => {
          const meta = describeAction(item.action);
          const Icon = meta.icon;
          return (
            <li
              key={item.id}
              className="border-line bg-surface-2 flex items-center gap-3 rounded-xl border px-3 py-2.5"
            >
              <span className="border-line bg-surface text-brand-ink flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border">
                <Icon size={15} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-ink truncate text-[13px] font-semibold">{meta.label}</p>
                <p className="text-ink-3 text-xs" title={new Date(item.createdAt).toLocaleString()}>
                  {relativeTime(item.createdAt)}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    );
  }

  return (
    <ol className="relative space-y-1">
      <span aria-hidden="true" className="bg-line absolute top-3 bottom-3 left-[17px] w-px" />
      {items.slice(0, limit).map((item) => {
        const meta = describeAction(item.action);
        const Icon = meta.icon;
        return (
          <li key={item.id} className="relative flex items-start gap-3 rounded-xl p-1.5">
            <span className="border-line bg-surface text-brand-ink relative z-10 flex h-[26px] w-[26px] shrink-0 translate-x-[4px] items-center justify-center rounded-lg border">
              <Icon size={14} />
            </span>
            <div className="min-w-0 flex-1 pl-1">
              <p className="text-ink text-sm font-semibold">{meta.label}</p>
              <p className="text-ink-3 text-xs" title={new Date(item.createdAt).toLocaleString()}>
                {relativeTime(item.createdAt)}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
