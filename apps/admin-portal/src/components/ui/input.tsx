import { forwardRef, type InputHTMLAttributes, type LabelHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/**
 * Input — 05_UI_UX_DESIGN_SYSTEM.md Section 17: labels are always visible
 * (never placeholder-only), enforced by Label below always being used
 * alongside this component in every screen, never in place of it.
 */
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "min-h-11 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm",
        "focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:outline-none",
        "disabled:cursor-not-allowed disabled:bg-neutral-100",
        "aria-[invalid=true]:border-red-500 aria-[invalid=true]:ring-red-500",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("mb-1.5 block text-sm font-medium text-neutral-900", className)}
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
    <p id={id} role="alert" className="mt-1 text-sm text-red-600">
      {message}
    </p>
  );
}
