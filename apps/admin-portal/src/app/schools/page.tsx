"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { createSchoolApiClient, type SchoolData, PermissionGuard } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { SearchBox } from "@/components/ui/search-box";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

export default function SchoolListPage() {
  const [client] = useState(() => createSchoolApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [items, setItems] = useState<SchoolData[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "createdAt">("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 20;

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setIsLoading(true);
    });
    client
      .listSchools({
        page,
        pageSize,
        search: search || undefined,
        status: status || undefined,
        sortBy,
        sortOrder,
      })
      .then((res) => {
        if (cancelled) return;
        setItems(res.items);
        setTotal(res.total);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load Schools.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [client, page, search, status, sortBy, sortOrder]);

  const columns: DataGridColumn<SchoolData>[] = [
    {
      key: "name",
      header: "Name",
      render: (row) => (
        <Link href={`/schools/${row.id}`} className="text-brand-ink font-semibold hover:underline">
          {row.name}
        </Link>
      ),
    },
    { key: "slug", header: "Slug", render: (row) => row.slug },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            row.subscriptionStatus === "active"
              ? "bg-green-100 text-green-800"
              : row.subscriptionStatus === "suspended" || row.subscriptionStatus === "cancelled"
                ? "bg-red-100 text-red-800"
                : "bg-neutral-100 text-neutral-700"
          }`}
        >
          {row.isDeleted ? "Archived" : row.subscriptionStatus}
        </span>
      ),
    },
    {
      key: "createdAt",
      header: "Created",
      render: (row) => new Date(row.createdAt).toLocaleDateString(),
    },
  ];

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
        <div className="flex items-center justify-between">
          <h1 className="page-title">Schools</h1>
          <PermissionGuard permission="school:create">
            <Link href="/schools/new">
              <Button type="button" className="w-auto">
                + New School
              </Button>
            </Link>
          </PermissionGuard>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <SearchBox placeholder="Search by name or slug…" onSearch={setSearch} />
          </div>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="sm:w-48">
            <option value="">All statuses</option>
            <option value="trial">Trial</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="cancelled">Cancelled</option>
          </Select>
          <Select
            aria-label="Sort by"
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [by, order] = e.target.value.split(":") as [
                "name" | "createdAt",
                "asc" | "desc",
              ];
              setSortBy(by);
              setSortOrder(order);
            }}
            className="sm:w-48"
          >
            <option value="createdAt:desc">Newest first</option>
            <option value="createdAt:asc">Oldest first</option>
            <option value="name:asc">Name A–Z</option>
            <option value="name:desc">Name Z–A</option>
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
            emptyTitle="No Schools yet"
            emptyMessage="Create the first School to get started."
            page={page}
            totalPages={Math.max(1, Math.ceil(total / pageSize))}
            onPageChange={setPage}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
