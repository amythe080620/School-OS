import { forwardRef, type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/**
 * Select — mirrors Input's (Task 1.7) styling conventions exactly
 * (min-h-11 touch target, same border/focus treatment) so form controls
 * are visually consistent regardless of which primitive is used
 * (05_UI_UX_DESIGN_SYSTEM.md Section 17's Form Standards).
 */
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        "min-h-11 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm",
        "focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:outline-none",
        "disabled:cursor-not-allowed disabled:bg-neutral-100",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  ),
);
Select.displayName = "Select";
