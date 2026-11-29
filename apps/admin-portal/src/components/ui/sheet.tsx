"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { IconX } from "./icons";

/**
 * Sheet / Drawer (Task 1.10, 05_UI_UX_DESIGN_SYSTEM.md Section 21).
 * Same native <dialog>-based accessibility foundation as Dialog - only
 * positioning/animation differ: bottom sheet at Compact tier, side panel
 * at larger tiers. The Mobile navigation drawer is built on this.
 */
export function Sheet({
  open,
  onClose,
  title,
  side = "bottom",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  side?: "bottom" | "left" | "right";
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

  const positionClasses = {
    bottom:
      "ui-sheet-bottom inset-x-0 bottom-0 top-auto m-0 max-h-[85vh] w-full max-w-none rounded-t-3xl sm:inset-y-0 sm:left-auto sm:right-0 sm:top-0 sm:h-full sm:max-h-none sm:w-96 sm:rounded-none",
    left: "ui-sheet-left inset-y-0 left-0 top-0 m-0 h-full max-h-none w-80 max-w-[86vw] rounded-r-3xl",
    right:
      "ui-sheet-right inset-y-0 right-0 left-auto top-0 m-0 h-full max-h-none w-96 max-w-[90vw] rounded-l-3xl",
  }[side];

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={onClose}
      aria-labelledby="sheet-title"
      className={cn(
        "ui-sheet border-line bg-rail text-ink shadow-pop fixed overflow-y-auto border p-5",
        positionClasses,
      )}
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 id="sheet-title" className="text-ink text-base font-extrabold tracking-tight">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="text-ink-3 hover:bg-surface-3 hover:text-ink flex h-10 w-10 items-center justify-center rounded-xl transition"
        >
          <IconX size={18} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
