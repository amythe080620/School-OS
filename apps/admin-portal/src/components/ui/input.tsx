import { forwardRef, type InputHTMLAttributes, type LabelHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { IconAlert } from "./icons";

/**
 * Shared field styling for Input / Select / DatePicker so every form
 * control looks and behaves identically (05_UI_UX_DESIGN_SYSTEM.md
 * Section 17). THERAY: 1.5px hairline, 12px radius, brand focus ring.
 */
export const FIELD_CLASSES = cn(
  "min-h-11 w-full rounded-xl border border-line-strong bg-surface px-3.5 py-2 text-sm text-ink dark:bg-rail",
  "shadow-[0_1px_0_rgba(15,23,42,0.02)] transition-[border-color,box-shadow] duration-150",
  "placeholder:text-ink-3 hover:border-ink-3/60",
  "focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/15 focus-visible:outline-none",
  "disabled:cursor-not-allowed disabled:bg-surface-3 disabled:text-ink-3",
  "aria-[invalid=true]:border-danger aria-[invalid=true]:ring-4 aria-[invalid=true]:ring-danger/15",
);

/**
 * Input — 05_UI_UX_DESIGN_SYSTEM.md Section 17: labels are always visible
 * (never placeholder-only), enforced by Label below always being used
 * alongside this component in every screen, never in place of it.
 */
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input ref={ref} className={cn(FIELD_CLASSES, className)} {...props} />
  ),
);
Input.displayName = "Input";

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("text-ink-2 mb-1.5 block text-[13px] font-semibold", className)}
      {...props}
    />
  );
}

/**
 * Field-level error message — 05_UI_UX_DESIGN_SYSTEM.md Section 18:
 * specific, actionable, programmatically associated (via aria-describedby
 * at the call site) so assistive technology announces it.
 */
export function FieldError({ id, message }: { id: string; message?: string | undefined }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-danger mt-1.5 flex items-center gap-1.5 text-[13px]">
      <IconAlert size={14} />
      {message}
    </p>
  );
}
