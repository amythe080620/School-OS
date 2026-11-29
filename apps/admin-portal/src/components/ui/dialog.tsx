"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Dialog (Task 1.10, 05_UI_UX_DESIGN_SYSTEM.md Section 25).
 *
 * Built on the native HTML <dialog> element: showModal() provides focus
 * trapping, Escape-to-close, ::backdrop and correct aria semantics for
 * free (Section 34). Styling: THERAY elevated sheet - 24px radius,
 * blurred backdrop, entrance animation (globals.css .ui-dialog).
 */
export function Dialog({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={onClose}
      aria-labelledby="dialog-title"
      className={cn(
        "ui-dialog border-line bg-elevated text-ink shadow-pop m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border p-6 sm:p-7",
      )}
    >
      <h2 id="dialog-title" className="text-ink mb-3 text-lg font-extrabold tracking-tight">
        {title}
      </h2>
      {children}
    </dialog>
  );
}
