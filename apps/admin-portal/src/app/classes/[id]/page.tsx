"use client";

import { useState, useEffect, useCallback, use } from "react";
import Link from "next/link";
import {
  createClassApiClient,
  type ClassData,
  PermissionGuard,
  RequireAuth,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SkeletonStack } from "@/components/ui/skeleton";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

export default function ClassDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequireAuth>
      <DashboardLayout>
        <ClassDetails id={id} />
      </DashboardLayout>
    </RequireAuth>
  );
}

function ClassDetails({ id }: { id: string }) {
  const [client] = useState(() => createClassApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [schoolClass, setSchoolClass] = useState<ClassData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isActing, setIsActing] = useState(false);

  const load = useCallback(() => {
    let cancelled = false;
    client
      .getClass(id)
      .then((data) => {
        if (!cancelled) setSchoolClass(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load Class.");
      });
    return () => {
      cancelled = true;
    };
  }, [client, id]);

  useEffect(() => load(), [load]);

  async function handleArchiveToggle() {
    if (!schoolClass) return;
    setIsActing(true);
    try {
      const updated = schoolClass.isDeleted
        ? await client.restoreClass(id)
        : await client.archiveClass(id);
      setSchoolClass(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setIsActing(false);
      setConfirmOpen(false);
    }
  }

  async function handleStatusToggle() {
    if (!schoolClass) return;
    setIsActing(true);
    try {
      const updated = await client.setClassStatus(
        id,
        schoolClass.status === "active" ? "inactive" : "active",
      );
      setSchoolClass(updated);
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

  if (!schoolClass) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 lg:py-8">
        <SkeletonStack count={4} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex items-center justify-between">
        <h1 className="page-title">{schoolClass.name}</h1>
        <PermissionGuard permission="class:update">
          <Link href={`/classes/${id}/edit`}>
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
            <dd className="text-sm text-neutral-900">{schoolClass.code}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Status</dt>
            <dd className="text-sm text-neutral-900">
              {schoolClass.isDeleted ? "Archived" : schoolClass.status}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Capacity</dt>
            <dd className="text-sm text-neutral-900">{schoolClass.capacity ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Display order</dt>
            <dd className="text-sm text-neutral-900">{schoolClass.displayOrder}</dd>
          </div>
        </dl>
      </Card>

      <div className="flex flex-wrap gap-2">
        <PermissionGuard permission="class:update">
          <Button
            type="button"
            variant="secondary"
            className="w-auto"
            isLoading={isActing}
            onClick={() => void handleStatusToggle()}
          >
            Mark {schoolClass.status === "active" ? "Inactive" : "Active"}
          </Button>
        </PermissionGuard>
        <PermissionGuard permission="class:delete">
          <Button
            type="button"
            variant="destructive"
            className="w-auto"
            onClick={() => setConfirmOpen(true)}
          >
            {schoolClass.isDeleted ? "Restore Class" : "Archive Class"}
          </Button>
        </PermissionGuard>
      </div>

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void handleArchiveToggle()}
        title={schoolClass.isDeleted ? "Restore Class" : "Archive Class"}
        message={
          schoolClass.isDeleted
            ? "This will make the Class active again."
            : "This will soft-delete the Class. It can be restored later."
        }
        confirmLabel={schoolClass.isDeleted ? "Restore" : "Archive"}
        variant={schoolClass.isDeleted ? "primary" : "destructive"}
        isConfirming={isActing}
      />
    </div>
  );
}
