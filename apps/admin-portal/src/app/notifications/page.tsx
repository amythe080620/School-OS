"use client";

import { useState, useEffect } from "react";
import {
  createNotificationApiClient,
  type NotificationDeliveryData,
  RequireAuth,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { Select } from "@/components/ui/select";

export default function NotificationsPage() {
  return (
    <RequireAuth>
      <DashboardLayout>
        <NotificationCenter />
      </DashboardLayout>
    </RequireAuth>
  );
}

function eventLabel(event: NotificationDeliveryData["event"]): string {
  if (event.eventType.startsWith("attendance.student_absent")) return "Student marked absent";
  if (event.eventType === "announcement.posted")
    return `New announcement: ${String(event.payload.title ?? "")}`;
  return event.eventType;
}

function NotificationCenter() {
  const [client] = useState(() => createNotificationApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [items, setItems] = useState<NotificationDeliveryData[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 20;

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setIsLoading(true);
    });
    client
      .listNotifications(page, pageSize, unreadOnly)
      .then((res) => {
        if (cancelled) return;
        setItems(res.items);
        setTotal(res.total);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Could not load notifications.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [client, page, unreadOnly]);

  async function handleMarkRead(id: string) {
    try {
      const updated = await client.markRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? updated : n)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not mark as read.");
    }
  }

  const columns: DataGridColumn<NotificationDeliveryData>[] = [
    {
      key: "event",
      header: "Notification",
      render: (row) => (
        <div>
          <div
            className={`text-sm ${row.status === "read" ? "text-neutral-500" : "font-medium text-neutral-900"}`}
          >
            {eventLabel(row.event)}
          </div>
          <div className="text-xs text-neutral-400">{new Date(row.createdAt).toLocaleString()}</div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) =>
        row.status === "read" ? (
          <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-700">
            Read
          </span>
        ) : (
          <button
            type="button"
            onClick={() => void handleMarkRead(row.id)}
            className="min-h-11 rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-800"
          >
            Mark read
          </button>
        ),
    },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex items-center justify-between">
        <h1 className="page-title">Notifications</h1>
        <Select
          aria-label="Filter"
          value={unreadOnly ? "unread" : "all"}
          onChange={(e) => setUnreadOnly(e.target.value === "unread")}
          className="w-40"
        >
          <option value="all">All</option>
          <option value="unread">Unread only</option>
        </Select>
      </div>

      {error ? (
        <p
          role="alert"
          className="border-danger/25 bg-danger-soft text-danger rounded-xl border p-4 text-sm"
        >
          {error}
        </p>
      ) : (
        <DataGrid
          columns={columns}
          rows={items}
          rowKey={(row) => row.id}
          isLoading={isLoading}
          emptyTitle="No notifications yet"
          emptyMessage="You'll see updates from your School here."
          page={page}
          totalPages={Math.max(1, Math.ceil(total / pageSize))}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
