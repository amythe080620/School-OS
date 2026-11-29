"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { createHomeworkApiClient, type HomeworkData, PermissionGuard } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { Button } from "@/components/ui/button";

export default function HomeworkListPage() {
  const [client] = useState(() => createHomeworkApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [items, setItems] = useState<HomeworkData[]>([]);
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
      .listHomework({ page, pageSize, sortBy: "dueDate", sortOrder: "desc" })
      .then((res) => {
        if (cancelled) return;
        setItems(res.items);
        setTotal(res.total);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load Homework.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [client, page]);

  const columns: DataGridColumn<HomeworkData>[] = [
    {
      key: "title",
      header: "Title",
      render: (row) => (
        <Link href={`/homework/${row.id}`} className="text-brand-ink font-semibold hover:underline">
          {row.title}
        </Link>
      ),
    },
    { key: "assignedDate", header: "Assigned", render: (row) => row.assignedDate },
    { key: "dueDate", header: "Due", render: (row) => row.dueDate },
  ];

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
        <div className="flex items-center justify-between">
          <h1 className="page-title">Homework</h1>
          <PermissionGuard permission="homework:create">
            <Link href="/homework/new">
              <Button type="button" className="w-auto">
                + Assign Homework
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
            emptyTitle="No Homework assigned yet"
            emptyMessage="Assign the first Homework to get started."
            page={page}
            totalPages={Math.max(1, Math.ceil(total / pageSize))}
            onPageChange={setPage}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
