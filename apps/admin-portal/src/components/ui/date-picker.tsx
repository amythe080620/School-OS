import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/**
 * Date Picker (Task 1.10). Built on the native <input type="date">
 * rather than a custom calendar widget - native date inputs are fully
 * keyboard-accessible and mobile-optimized out of the box (each platform
 * renders its own well-tested picker UI), satisfying
 * 05_UI_UX_DESIGN_SYSTEM.md Section 2's Mobile-First and Section 35's
 * Keyboard Navigation requirements without hand-building focus
 * management, keyboard interaction, and localization logic a native
 * control already provides correctly. A custom calendar widget is a
 * reasonable future enhancement once a specific screen's design need
 * (e.g., a date-range academic calendar view) justifies the added
 * complexity - not fabricated speculatively now (YAGNI,
 * 06_DEVELOPMENT_RULES.md Section 21).
 */
export const DatePicker = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      type="date"
      className={cn(
        "min-h-11 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm",
        "focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:outline-none",
        "disabled:cursor-not-allowed disabled:bg-neutral-100",
        className,
      )}
      {...props}
    />
  ),
);
DatePicker.displayName = "DatePicker";
