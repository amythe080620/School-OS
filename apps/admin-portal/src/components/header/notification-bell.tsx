"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  createNotificationApiClient,
  type NotificationDeliveryData,
  type NotificationEventData,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { Sheet } from "@/components/ui/sheet";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonStack } from "@/components/ui/skeleton";
import { IconArrowRight, IconBell } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

/**
 * Notification Bell (Task 1.10, wired to the Communication Module built
 * in Phase 4): live unread badge (GET /v1/notifications/unread-count,
 * refreshed every minute) and a side panel with the latest in-app
 * notifications, linking through to the full Notifications screen.
 */
const REFRESH_MS = 60_000;

function describe(event: NotificationEventData): string {
  if (event.eventType.startsWith("attendance.student_absent")) return "Student marked absent";
  if (event.eventType === "announcement.posted")
    return `New announcement: ${String(event.payload.title ?? "")}`;
  return event.eventType.replace(/[._]/g, " ");
}

export function NotificationBell() {
  const [client] = useState(() => createNotificationApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<NotificationDeliveryData[] | null>(null);

  const refreshCount = useCallback(() => {
    client
      .getUnreadCount()
      .then((res) => setUnread(res.count))
      .catch(() => {
        // Badge is best-effort; the bell itself still works.
      });
  }, [client]);

  useEffect(() => {
    Promise.resolve().then(refreshCount);
    const timer = setInterval(refreshCount, REFRESH_MS);
    return () => clearInterval(timer);
  }, [refreshCount]);

  function openPanel() {
    setOpen(true);
    setItems(null);
    client
      .listNotifications(1, 8)
      .then((res) => setItems(res.items))
      .catch(() => setItems([]));
  }

  return (
    <>
      <button
        type="button"
        onClick={openPanel}
        aria-label={unread > 0 ? `Notifications (${unread} unread)` : "Notifications"}
        className="border-line bg-surface-2 text-ink-2 hover:border-line-strong hover:text-ink relative flex h-10 w-10 items-center justify-center rounded-xl border transition"
      >
        <IconBell size={18} />
        {unread > 0 && (
          <span className="bg-brand-gradient ring-canvas absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white ring-2">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Notifications" side="right">
        {items === null ? (
          <SkeletonStack count={4} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<IconBell size={24} />}
            title="You're all caught up"
            message="New absence alerts and announcements will show up here."
          />
        ) : (
          <ul className="space-y-2">
            {items.map((n) => (
              <li
                key={n.id}
                className={cn(
                  "border-line rounded-2xl border p-3.5",
                  n.readAt ? "bg-surface" : "bg-brand-soft",
                )}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                      n.readAt ? "bg-line-strong" : "bg-brand-gradient",
                    )}
                  />
                  <div className="min-w-0">
                    <p className="text-ink text-sm font-semibold first-letter:uppercase">
                      {describe(n.event)}
                    </p>
                    <p className="text-ink-3 mt-0.5 text-xs">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        <Link
          href="/notifications"
          onClick={() => setOpen(false)}
          className="border-line text-brand-ink hover:bg-surface-3 mt-4 flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-sm font-semibold transition"
        >
          View all notifications
          <IconArrowRight size={15} />
        </Link>
      </Sheet>
    </>
  );
}
