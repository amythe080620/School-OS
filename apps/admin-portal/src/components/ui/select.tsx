import { forwardRef, type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { FIELD_CLASSES } from "./input";

/**
 * Select — mirrors Input's styling exactly (shared FIELD_CLASSES) so form
 * controls are visually consistent regardless of which primitive is used
 * (05_UI_UX_DESIGN_SYSTEM.md Section 17). The native arrow is replaced by
 * a theme-aware chevron (--select-chevron in globals.css); the element
 * itself stays a real <select> for full keyboard/mobile support.
 */
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        FIELD_CLASSES,
        "cursor-pointer appearance-none bg-[image:var(--select-chevron)] bg-[length:16px_16px] bg-[position:right_0.8rem_center] bg-no-repeat pr-10",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  ),
);
Select.displayName = "Select";
