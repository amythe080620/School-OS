"use client";

import { useState, useEffect, useCallback, use } from "react";
import {
  createAnnouncementApiClient,
  type AnnouncementData,
  PermissionGuard,
  RequireAuth,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SkeletonStack } from "@/components/ui/skeleton";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

export default function AnnouncementDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequireAuth>
      <DashboardLayout>
        <AnnouncementDetail id={id} />
      </DashboardLayout>
    </RequireAuth>
  );
}

function AnnouncementDetail({ id }: { id: string }) {
  const [client] = useState(() => createAnnouncementApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [announcementRow, setAnnouncementRow] = useState<AnnouncementData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isActing, setIsActing] = useState(false);

  const load = useCallback(() => {
    let cancelled = false;
    client
      .getAnnouncement(id)
      .then((row) => {
        if (!cancelled) setAnnouncementRow(row);
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Could not load Announcement.");
      });
    return () => {
      cancelled = true;
    };
  }, [client, id]);

  useEffect(() => load(), [load]);

  async function handleArchiveToggle() {
    if (!announcementRow) return;
    setIsActing(true);
    try {
      const updated = announcementRow.isDeleted
        ? await client.restoreAnnouncement(id)
        : await client.archiveAnnouncement(id);
      setAnnouncementRow(updated);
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

  if (!announcementRow) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 lg:py-8">
        <SkeletonStack count={4} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title">{announcementRow.title}</h1>

      <Card>
        <p className="text-sm whitespace-pre-wrap text-neutral-700">{announcementRow.body}</p>
        <div className="mt-4 flex flex-wrap gap-1">
          {announcementRow.audienceRoles.map((role) => (
            <span
              key={role}
              className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-700"
            >
              {role.replace("_", " ")}
            </span>
          ))}
        </div>
        <p className="mt-3 text-xs text-neutral-400">
          Posted {new Date(announcementRow.createdAt).toLocaleString()}
          {announcementRow.isDeleted ? " · Archived" : ""}
        </p>
      </Card>

      <PermissionGuard permission="announcement:delete">
        <Button
          type="button"
          variant="destructive"
          className="w-auto"
          onClick={() => setConfirmOpen(true)}
        >
          {announcementRow.isDeleted ? "Restore Announcement" : "Archive Announcement"}
        </Button>
      </PermissionGuard>

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void handleArchiveToggle()}
        title={announcementRow.isDeleted ? "Restore Announcement" : "Archive Announcement"}
        message={
          announcementRow.isDeleted
            ? "This will make the Announcement active again."
            : "This will soft-delete the Announcement. It can be restored later."
        }
        confirmLabel={announcementRow.isDeleted ? "Restore" : "Archive"}
        variant={announcementRow.isDeleted ? "primary" : "destructive"}
        isConfirming={isActing}
      />
    </div>
  );
}
