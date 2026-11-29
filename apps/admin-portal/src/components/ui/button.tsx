import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/**
 * Button — implements the fixed variant set from
 * 05_UI_UX_DESIGN_SYSTEM.md Section 16: one clear purpose per variant,
 * never mixed. min-h-11 (44px) satisfies Section 36's Touch Target
 * Standards at every variant/size.
 *
 * Visual language: THERAY - primary actions carry the signature spectrum
 * gradient with an inset highlight and glow; secondary is a quiet surface
 * button; tertiary is a ghost.
 */
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "destructive" | "tertiary";
  isLoading?: boolean;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-brand-gradient text-white shadow-[0_6px_18px_-6px_rgba(124,58,237,0.55),inset_0_1px_0_rgba(255,255,255,0.25)] hover:brightness-110 hover:shadow-[0_10px_24px_-6px_rgba(124,58,237,0.65),inset_0_1px_0_rgba(255,255,255,0.25)] active:brightness-95 disabled:opacity-55 disabled:shadow-none",
  secondary:
    "border border-line-strong bg-surface text-ink shadow-card hover:border-brand/40 hover:bg-surface-2 disabled:opacity-55",
  destructive:
    "bg-danger text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:brightness-110 disabled:opacity-55 dark:text-[#2a0a0a]",
  tertiary: "bg-transparent text-ink-2 hover:bg-surface-3 hover:text-ink disabled:opacity-55",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", isLoading, className, disabled, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          "inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap transition-all duration-150",
          "focus-visible:ring-brand/50 focus-visible:ring-offset-canvas focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
          "disabled:cursor-not-allowed",
          VARIANT_CLASSES[variant],
          className,
        )}
        aria-busy={isLoading}
        {...props}
      >
        {isLoading ? (
          <>
            <span
              aria-hidden="true"
              className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
            />
            Please wait…
          </>
        ) : (
          children
        )}
      </button>
    );
  },
);
Button.displayName = "Button";
