"use client";

import { useState, useEffect, useCallback, use } from "react";
import Link from "next/link";
import {
  createAcademicSessionApiClient,
  type AcademicSessionData,
  PermissionGuard,
  RequireAuth,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SkeletonStack } from "@/components/ui/skeleton";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

export default function AcademicSessionDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <RequireAuth>
      <DashboardLayout>
        <SessionDetails id={id} />
      </DashboardLayout>
    </RequireAuth>
  );
}

function SessionDetails({ id }: { id: string }) {
  const [client] = useState(() =>
    createAcademicSessionApiClient(getClientEnv().NEXT_PUBLIC_APP_URL),
  );
  const [session, setSession] = useState<AcademicSessionData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<"activate" | "close" | "archive" | null>(null);
  const [isActing, setIsActing] = useState(false);

  const load = useCallback(() => {
    let cancelled = false;
    client
      .getSession(id)
      .then((data) => {
        if (!cancelled) setSession(data);
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Could not load Academic Session.");
      });
    return () => {
      cancelled = true;
    };
  }, [client, id]);

  useEffect(() => load(), [load]);

  async function handleConfirmedAction() {
    if (!confirmAction) return;
    setIsActing(true);
    try {
      const updated =
        confirmAction === "activate"
          ? await client.activateSession(id)
          : confirmAction === "close"
            ? await client.closeSession(id)
            : await client.archiveSession(id);
      setSession(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setIsActing(false);
      setConfirmAction(null);
    }
  }

  async function handleRestore() {
    setIsActing(true);
    try {
      const updated = await client.restoreSession(id);
      setSession(updated);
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

  if (!session) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 lg:py-8">
        <SkeletonStack count={4} />
      </div>
    );
  }

  const isClosed = session.status === "closed";

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex items-center justify-between">
        <h1 className="page-title">
          {session.name} {session.status === "active" && !session.isDeleted && "★"}
        </h1>
        <PermissionGuard permission="academic_session:update">
          {!isClosed && !session.isDeleted && (
            <Link href={`/academic-sessions/${id}/edit`}>
              <Button type="button" variant="secondary" className="w-auto">
                Edit
              </Button>
            </Link>
          )}
        </PermissionGuard>
      </div>

      {isClosed && (
        <p role="status" className="rounded-lg bg-neutral-100 p-3 text-sm text-neutral-700">
          This session is closed and read-only.
        </p>
      )}

      <Card>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-neutral-500">Code</dt>
            <dd className="text-sm text-neutral-900">{session.code}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Status</dt>
            <dd className="text-sm text-neutral-900">
              {session.isDeleted ? "Archived" : session.status}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Start date</dt>
            <dd className="text-sm text-neutral-900">{session.startDate}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">End date</dt>
            <dd className="text-sm text-neutral-900">{session.endDate}</dd>
          </div>
        </dl>
      </Card>

      <PermissionGuard permission="academic_session:update">
        <div className="flex flex-wrap gap-2">
          {!session.isDeleted && session.status === "inactive" && (
            <Button type="button" className="w-auto" onClick={() => setConfirmAction("activate")}>
              Activate Session
            </Button>
          )}
          {!session.isDeleted && session.status === "active" && (
            <Button
              type="button"
              variant="secondary"
              className="w-auto"
              onClick={() => setConfirmAction("close")}
            >
              Close Session
            </Button>
          )}
          <PermissionGuard permission="academic_session:delete">
            {!session.isDeleted && session.status === "inactive" && (
              <Button
                type="button"
                variant="destructive"
                className="w-auto"
                onClick={() => setConfirmAction("archive")}
              >
                Archive Session
              </Button>
            )}
            {session.isDeleted && (
              <Button
                type="button"
                className="w-auto"
                isLoading={isActing}
                onClick={() => void handleRestore()}
              >
                Restore Session
              </Button>
            )}
          </PermissionGuard>
        </div>
      </PermissionGuard>

      <ConfirmationDialog
        open={confirmAction !== null}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => void handleConfirmedAction()}
        title={
          confirmAction === "activate"
            ? "Activate Session"
            : confirmAction === "close"
              ? "Close Session"
              : "Archive Session"
        }
        message={
          confirmAction === "activate"
            ? "This will deactivate any other active session for this School and make this one current."
            : confirmAction === "close"
              ? "This will finalize the session, making it read-only. This cannot be easily undone."
              : "This will soft-delete the session. It can be restored later."
        }
        confirmLabel={
          confirmAction === "activate"
            ? "Activate"
            : confirmAction === "close"
              ? "Close"
              : "Archive"
        }
        variant={confirmAction === "archive" ? "destructive" : "primary"}
        isConfirming={isActing}
      />
    </div>
  );
}
