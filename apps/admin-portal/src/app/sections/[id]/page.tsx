"use client";

import { useState, useEffect, useCallback, use } from "react";
import Link from "next/link";
import {
  createSectionApiClient,
  type SectionData,
  PermissionGuard,
  RequireAuth,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SkeletonStack } from "@/components/ui/skeleton";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

export default function SectionDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequireAuth>
      <DashboardLayout>
        <SectionDetails id={id} />
      </DashboardLayout>
    </RequireAuth>
  );
}

function SectionDetails({ id }: { id: string }) {
  const [client] = useState(() => createSectionApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [section, setSection] = useState<SectionData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isActing, setIsActing] = useState(false);

  const load = useCallback(() => {
    let cancelled = false;
    client
      .getSection(id)
      .then((data) => {
        if (!cancelled) setSection(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load Section.");
      });
    return () => {
      cancelled = true;
    };
  }, [client, id]);

  useEffect(() => load(), [load]);

  async function handleArchiveToggle() {
    if (!section) return;
    setIsActing(true);
    try {
      const updated = section.isDeleted
        ? await client.restoreSection(id)
        : await client.archiveSection(id);
      setSection(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setIsActing(false);
      setConfirmOpen(false);
    }
  }

  async function handleStatusToggle() {
    if (!section) return;
    setIsActing(true);
    try {
      const updated = await client.setSectionStatus(
        id,
        section.status === "active" ? "inactive" : "active",
      );
      setSection(updated);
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

  if (!section) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 lg:py-8">
        <SkeletonStack count={4} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex items-center justify-between">
        <h1 className="page-title">{section.name}</h1>
        <PermissionGuard permission="section:update">
          <Link href={`/sections/${id}/edit`}>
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
            <dd className="text-sm text-neutral-900">{section.code}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Status</dt>
            <dd className="text-sm text-neutral-900">
              {section.isDeleted ? "Archived" : section.status}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Capacity</dt>
            <dd className="text-sm text-neutral-900">{section.capacity ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Display order</dt>
            <dd className="text-sm text-neutral-900">{section.displayOrder}</dd>
          </div>
        </dl>
      </Card>

      <div className="flex flex-wrap gap-2">
        <PermissionGuard permission="section:update">
          <Button
            type="button"
            variant="secondary"
            className="w-auto"
            isLoading={isActing}
            onClick={() => void handleStatusToggle()}
          >
            Mark {section.status === "active" ? "Inactive" : "Active"}
          </Button>
        </PermissionGuard>
        <PermissionGuard permission="section:delete">
          <Button
            type="button"
            variant="destructive"
            className="w-auto"
            onClick={() => setConfirmOpen(true)}
          >
            {section.isDeleted ? "Restore Section" : "Archive Section"}
          </Button>
        </PermissionGuard>
      </div>

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void handleArchiveToggle()}
        title={section.isDeleted ? "Restore Section" : "Archive Section"}
        message={
          section.isDeleted
            ? "This will make the Section active again."
            : "This will soft-delete the Section. It can be restored later."
        }
        confirmLabel={section.isDeleted ? "Restore" : "Archive"}
        variant={section.isDeleted ? "primary" : "destructive"}
        isConfirming={isActing}
      />
    </div>
  );
}
