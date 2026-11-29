"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  createAnnouncementApiClient,
  type AnnouncementData,
  PermissionGuard,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { Button } from "@/components/ui/button";

export default function AnnouncementListPage() {
  const [client] = useState(() => createAnnouncementApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [items, setItems] = useState<AnnouncementData[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 20;

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setIsLoading(true);
    });
    client
      .listAnnouncements({ page, pageSize })
      .then((res) => {
        if (cancelled) return;
        setItems(res.items);
        setTotal(res.total);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Could not load Announcements.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [client, page]);

  const columns: DataGridColumn<AnnouncementData>[] = [
    {
      key: "title",
      header: "Title",
      render: (row) => (
        <Link
          href={`/announcements/${row.id}`}
          className="text-brand-ink font-semibold hover:underline"
        >
          {row.title}
        </Link>
      ),
    },
    { key: "audienceRoles", header: "Audience", render: (row) => row.audienceRoles.join(", ") },
    {
      key: "createdAt",
      header: "Posted",
      render: (row) => new Date(row.createdAt).toLocaleDateString(),
    },
  ];

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
        <div className="flex items-center justify-between">
          <h1 className="page-title">Announcements</h1>
          <PermissionGuard permission="announcement:create">
            <Link href="/announcements/new">
              <Button type="button" className="w-auto">
                + New Announcement
              </Button>
            </Link>
          </PermissionGuard>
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
            emptyTitle="No Announcements yet"
            emptyMessage="Post the first Announcement to get started."
            page={page}
            totalPages={Math.max(1, Math.ceil(total / pageSize))}
            onPageChange={setPage}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
