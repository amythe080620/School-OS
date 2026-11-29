"use client";

import { Dialog } from "./dialog";
import { Button } from "./button";

/**
 * Confirmation Dialog (Task 1.10) — the standard "destructive actions are
 * paired with a confirmation step" pattern (05_UI_UX_DESIGN_SYSTEM.md
 * Section 16), as a reusable component.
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
      <p className="text-ink-2 mb-6 text-sm leading-relaxed">{message}</p>
      <div className="flex flex-col-reverse gap-2 sm:flex-row">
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
