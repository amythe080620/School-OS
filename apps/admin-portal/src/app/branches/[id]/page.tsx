"use client";

import { useState, useEffect, useCallback, use } from "react";
import Link from "next/link";
import {
  createBranchApiClient,
  type BranchData,
  PermissionGuard,
  RequireAuth,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SkeletonStack } from "@/components/ui/skeleton";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

export default function BranchDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequireAuth>
      <DashboardLayout>
        <BranchDetails id={id} />
      </DashboardLayout>
    </RequireAuth>
  );
}

function BranchDetails({ id }: { id: string }) {
  const [client] = useState(() => createBranchApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [branch, setBranch] = useState<BranchData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isActing, setIsActing] = useState(false);

  const load = useCallback(() => {
    let cancelled = false;
    client
      .getBranch(id)
      .then((data) => {
        if (!cancelled) setBranch(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load Branch.");
      });
    return () => {
      cancelled = true;
    };
  }, [client, id]);

  useEffect(() => load(), [load]);

  async function handleArchiveToggle() {
    if (!branch) return;
    setIsActing(true);
    try {
      const updated = branch.isDeleted
        ? await client.restoreBranch(id)
        : await client.archiveBranch(id);
      setBranch(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setIsActing(false);
      setConfirmOpen(false);
    }
  }

  async function handleStatusToggle() {
    if (!branch) return;
    setIsActing(true);
    try {
      const updated = await client.setBranchStatus(
        id,
        branch.status === "active" ? "inactive" : "active",
      );
      setBranch(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setIsActing(false);
    }
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <p
          role="alert"
          className="border-danger/25 bg-danger-soft text-danger rounded-xl border p-4 text-sm"
        >
          {error}
        </p>
      </div>
    );
  }

  if (!branch) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 lg:py-8">
        <SkeletonStack count={4} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex items-center justify-between">
        <h1 className="page-title">{branch.name}</h1>
        <PermissionGuard permission="branch:update">
          <Link href={`/branches/${id}/edit`}>
            <Button type="button" variant="secondary" className="w-auto">
              Edit
            </Button>
          </Link>
        </PermissionGuard>
      </div>

      <Card>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-neutral-500">Code</dt>
            <dd className="text-sm text-neutral-900">{branch.code}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Status</dt>
            <dd className="text-sm text-neutral-900">
              {branch.isDeleted ? "Archived" : branch.status}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Contact email</dt>
            <dd className="text-sm text-neutral-900">{branch.contactEmail ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Contact phone</dt>
            <dd className="text-sm text-neutral-900">{branch.contactPhone ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Working hours</dt>
            <dd className="text-sm text-neutral-900">
              {branch.workingHoursStart && branch.workingHoursEnd
                ? `${branch.workingHoursStart} – ${branch.workingHoursEnd}`
                : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Time zone</dt>
            <dd className="text-sm text-neutral-900">{branch.timezone ?? "—"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-neutral-500">Address</dt>
            <dd className="text-sm text-neutral-900">
              {[
                branch.addressLine1,
                branch.addressLine2,
                branch.city,
                branch.state,
                branch.postalCode,
                branch.country,
              ]
                .filter(Boolean)
                .join(", ") || "—"}
            </dd>
          </div>
        </dl>
      </Card>

      <div className="flex flex-wrap gap-2">
        <PermissionGuard permission="branch:update">
          <Button
            type="button"
            variant="secondary"
            className="w-auto"
            isLoading={isActing}
            onClick={() => void handleStatusToggle()}
          >
            Mark {branch.status === "active" ? "Inactive" : "Active"}
          </Button>
        </PermissionGuard>
        <PermissionGuard permission="branch:delete">
          <Button
            type="button"
            variant="destructive"
            className="w-auto"
            onClick={() => setConfirmOpen(true)}
          >
            {branch.isDeleted ? "Restore Branch" : "Archive Branch"}
          </Button>
        </PermissionGuard>
      </div>

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void handleArchiveToggle()}
        title={branch.isDeleted ? "Restore Branch" : "Archive Branch"}
        message={
          branch.isDeleted
            ? "This will make the Branch active again."
            : "This will soft-delete the Branch. It can be restored later."
        }
        confirmLabel={branch.isDeleted ? "Restore" : "Archive"}
        variant={branch.isDeleted ? "primary" : "destructive"}
        isConfirming={isActing}
      />
    </div>
  );
}
