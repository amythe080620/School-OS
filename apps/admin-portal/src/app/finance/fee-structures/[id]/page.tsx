"use client";

import { useState, useEffect, useCallback, use } from "react";
import {
  createFinanceApiClient,
  type FeeStructureData,
  type FeeStructureItemData,
  PermissionGuard,
  RequireAuth,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SkeletonStack } from "@/components/ui/skeleton";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

export default function FeeStructureDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequireAuth>
      <DashboardLayout>
        <FeeStructureDetail id={id} />
      </DashboardLayout>
    </RequireAuth>
  );
}

function FeeStructureDetail({ id }: { id: string }) {
  const [client] = useState(() => createFinanceApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [structure, setStructure] = useState<FeeStructureData | null>(null);
  const [items, setItems] = useState<FeeStructureItemData[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isActing, setIsActing] = useState(false);

  const load = useCallback(() => {
    let cancelled = false;
    client
      .getFeeStructure(id)
      .then((res) => {
        if (cancelled) return;
        setStructure(res.structure);
        setItems(res.items);
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Could not load Fee Structure.");
      });
    return () => {
      cancelled = true;
    };
  }, [client, id]);

  useEffect(() => load(), [load]);

  async function handleArchiveToggle() {
    if (!structure) return;
    setIsActing(true);
    try {
      const updated = structure.isDeleted
        ? await client.restoreFeeStructure(id)
        : await client.archiveFeeStructure(id);
      setStructure(updated);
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

  if (!structure) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 lg:py-8">
        <SkeletonStack count={4} />
      </div>
    );
  }

  const total = items.reduce((sum, it) => sum + Number(it.amount), 0);

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title">{structure.name}</h1>

      <Card>
        <p className="mb-4 text-sm text-neutral-600">
          {structure.description ?? "No description."}
        </p>
        <ul className="divide-y divide-neutral-200">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between py-2">
              <span className="text-sm text-neutral-900">{item.categoryName}</span>
              <span className="text-sm text-neutral-700">{Number(item.amount).toFixed(2)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex items-center justify-between border-t border-neutral-200 pt-3">
          <span className="text-sm font-semibold text-neutral-900">Total</span>
          <span className="text-sm font-semibold text-neutral-900">{total.toFixed(2)}</span>
        </div>
      </Card>

      <PermissionGuard permission="fee:delete">
        <Button
          type="button"
          variant="destructive"
          className="w-auto"
          onClick={() => setConfirmOpen(true)}
        >
          {structure.isDeleted ? "Restore" : "Archive"} Fee Structure
        </Button>
      </PermissionGuard>

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void handleArchiveToggle()}
        title={structure.isDeleted ? "Restore Fee Structure" : "Archive Fee Structure"}
        message={
          structure.isDeleted
            ? "This will make the Fee Structure active again."
            : "This will soft-delete the Fee Structure. Existing Fee Assignments remain intact."
        }
        confirmLabel={structure.isDeleted ? "Restore" : "Archive"}
        variant={structure.isDeleted ? "primary" : "destructive"}
        isConfirming={isActing}
      />
    </div>
  );
}
