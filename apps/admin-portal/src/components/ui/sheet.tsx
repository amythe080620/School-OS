"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Sheet / Drawer (Task 1.10, 05_UI_UX_DESIGN_SYSTEM.md Section 21:
 * "Drawers (bottom sheets at Compact tier, side panels at larger tiers)
 * are used for supplementary content or medium-complexity actions that
 * benefit from retaining context of the underlying screen"). Same native
 * <dialog>-based accessibility foundation as Dialog (dialog.tsx) - only
 * the positioning/animation differs, via responsive Tailwind classes
 * (bottom-anchored + full-width at Compact, right-anchored + fixed-width
 * at Expanded/Large per 05_UI_UX_DESIGN_SYSTEM.md Section 3's tiers).
 *
 * This IS the Mobile "Slide Drawer" navigation requirement (Task 1.10) -
 * the navigation drawer (navigation/mobile-drawer.tsx) is built on this
 * same primitive, not a separate implementation.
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
      "inset-x-0 bottom-0 top-auto m-0 w-full max-w-none rounded-t-lg rounded-b-none sm:inset-y-0 sm:left-auto sm:right-0 sm:top-0 sm:h-full sm:w-80 sm:rounded-none",
    left: "inset-y-0 left-0 top-0 m-0 h-full w-72 max-w-[85vw] rounded-none",
    right: "inset-y-0 right-0 left-auto top-0 m-0 h-full w-72 max-w-[85vw] rounded-none",
  }[side];

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={onClose}
      aria-labelledby="sheet-title"
      className={cn(
        "fixed border border-neutral-200 bg-white p-6 shadow-lg backdrop:bg-black/40",
        positionClasses,
      )}
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 id="sheet-title" className="text-base font-semibold text-neutral-900">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="min-h-11 min-w-11 rounded-md text-neutral-500 hover:bg-neutral-100"
        >
          ✕
        </button>
      </div>
      {children}
    </dialog>
  );
}
