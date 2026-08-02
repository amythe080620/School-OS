"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Dialog (Task 1.10, 05_UI_UX_DESIGN_SYSTEM.md Section 25).
 *
 * Built on the native HTML <dialog> element rather than a custom
 * div-based modal or a new dependency (DEC-007 selected shadcn/ui, which
 * is typically Radix-based, but @radix-ui is not yet an installed
 * dependency and adding one is a decision better made deliberately, not
 * as a side effect of this task). <dialog showModal()> provides real
 * accessibility for free: automatic focus trapping, Escape-to-close,
 * ::backdrop styling, and correct aria semantics - satisfying
 * 05_UI_UX_DESIGN_SYSTEM.md Section 34's Keyboard Navigation and
 * Section 25's Dialog requirements without reimplementing focus-trap
 * logic by hand.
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
        "w-[calc(100%-2rem)] max-w-md rounded-lg border border-neutral-200 bg-white p-6 shadow-lg",
        "backdrop:bg-black/40",
      )}
    >
      <h2 id="dialog-title" className="mb-4 text-base font-semibold text-neutral-900">
        {title}
      </h2>
      {children}
    </dialog>
  );
}
