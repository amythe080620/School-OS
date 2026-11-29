"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { createBranchApiClient, type BranchData, PermissionGuard } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { SearchBox } from "@/components/ui/search-box";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

export default function BranchListPage() {
  const [client] = useState(() => createBranchApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [items, setItems] = useState<BranchData[]>([]);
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
      .listBranches({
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
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load Branches.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [client, page, search, status, sortBy, sortOrder]);

  const columns: DataGridColumn<BranchData>[] = [
    {
      key: "name",
      header: "Name",
      render: (row) => (
        <Link href={`/branches/${row.id}`} className="text-brand-ink font-semibold hover:underline">
          {row.name}
        </Link>
      ),
    },
    { key: "code", header: "Code", render: (row) => row.code },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            row.isDeleted
              ? "bg-neutral-100 text-neutral-700"
              : row.status === "active"
                ? "bg-green-100 text-green-800"
                : "bg-red-100 text-red-800"
          }`}
        >
          {row.isDeleted ? "Archived" : row.status}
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
          <h1 className="page-title">Branches</h1>
          <PermissionGuard permission="branch:create">
            <Link href="/branches/new">
              <Button type="button" className="w-auto">
                + New Branch
              </Button>
            </Link>
          </PermissionGuard>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <SearchBox placeholder="Search by name or code…" onSearch={setSearch} />
          </div>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="sm:w-40">
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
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
            emptyTitle="No Branches yet"
            emptyMessage="Create the first Branch to get started."
            page={page}
            totalPages={Math.max(1, Math.ceil(total / pageSize))}
            onPageChange={setPage}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
