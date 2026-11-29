"use client";

import { useState, useEffect, useCallback, use } from "react";
import Link from "next/link";
import {
  createSchoolApiClient,
  type SchoolData,
  PermissionGuard,
  RequireAuth,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SkeletonStack } from "@/components/ui/skeleton";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

export default function SchoolDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequireAuth>
      <DashboardLayout>
        <SchoolDetails id={id} />
      </DashboardLayout>
    </RequireAuth>
  );
}

function SchoolDetails({ id }: { id: string }) {
  const [client] = useState(() => createSchoolApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [school, setSchool] = useState<SchoolData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isActing, setIsActing] = useState(false);

  const load = useCallback(() => {
    let cancelled = false;
    client
      .getSchool(id)
      .then((data) => {
        if (!cancelled) setSchool(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load School.");
      });
    return () => {
      cancelled = true;
    };
  }, [client, id]);

  useEffect(() => load(), [load]);

  async function handleArchiveToggle() {
    if (!school) return;
    setIsActing(true);
    try {
      const updated = school.isDeleted
        ? await client.restoreSchool(id)
        : await client.archiveSchool(id);
      setSchool(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setIsActing(false);
      setConfirmOpen(false);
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

  if (!school) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 lg:py-8">
        <SkeletonStack count={4} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex items-center justify-between">
        <h1 className="page-title">{school.name}</h1>
        <PermissionGuard permission="school:update">
          <Link href={`/schools/${id}/edit`}>
            <Button type="button" variant="secondary" className="w-auto">
              Edit
            </Button>
          </Link>
        </PermissionGuard>
      </div>

      <Card>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-neutral-500">Slug</dt>
            <dd className="text-sm text-neutral-900">{school.slug}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Status</dt>
            <dd className="text-sm text-neutral-900">
              {school.isDeleted ? "Archived" : school.subscriptionStatus}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Contact email</dt>
            <dd className="text-sm text-neutral-900">{school.contactEmail ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Contact phone</dt>
            <dd className="text-sm text-neutral-900">{school.contactPhone ?? "—"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-neutral-500">Address</dt>
            <dd className="text-sm text-neutral-900">
              {[
                school.addressLine1,
                school.addressLine2,
                school.city,
                school.state,
                school.postalCode,
                school.country,
              ]
                .filter(Boolean)
                .join(", ") || "—"}
            </dd>
          </div>
        </dl>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Link href={`/schools/${id}/settings`}>
          <Button type="button" variant="secondary" className="w-auto">
            Settings
          </Button>
        </Link>
        <PermissionGuard permission="school:delete">
          <Button
            type="button"
            variant="destructive"
            className="w-auto"
            onClick={() => setConfirmOpen(true)}
          >
            {school.isDeleted ? "Restore School" : "Archive School"}
          </Button>
        </PermissionGuard>
      </div>

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void handleArchiveToggle()}
        title={school.isDeleted ? "Restore School" : "Archive School"}
        message={
          school.isDeleted
            ? "This will make the School active again."
            : "This will soft-delete the School. It can be restored later."
        }
        confirmLabel={school.isDeleted ? "Restore" : "Archive"}
        variant={school.isDeleted ? "primary" : "destructive"}
        isConfirming={isActing}
      />
    </div>
  );
}
