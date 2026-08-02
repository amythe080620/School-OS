"use client";

import { Dialog } from "./dialog";
import { Button } from "./button";

/**
 * Confirmation Dialog (Task 1.10) — the standard pattern already used
 * conceptually in 05_UI_UX_DESIGN_SYSTEM.md Section 16 ("destructive
 * actions... paired with a confirmation step"), now a reusable component
 * instead of a one-off per-screen implementation. Sessions' "End session"
 * action (Task 1.9) is a natural first consumer for a future refinement,
 * not retrofitted here per "never rewrite completed work."
 */
export function ConfirmationDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Confirm",
  variant = "primary",
  isConfirming = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  variant?: "primary" | "destructive";
  isConfirming?: boolean;
}) {
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <p className="mb-6 text-sm text-neutral-600">{message}</p>
      <div className="flex gap-2">
        <Button type="button" variant="secondary" onClick={onClose} disabled={isConfirming}>
          Cancel
        </Button>
        <Button type="button" variant={variant} onClick={onConfirm} isLoading={isConfirming}>
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
