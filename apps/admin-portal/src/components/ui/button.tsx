import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/**
 * Button — implements the fixed variant set from
 * 05_UI_UX_DESIGN_SYSTEM.md Section 16: one clear purpose per variant,
 * never mixed. min-h-11 (44px) satisfies Section 36's Touch Target
 * Standards at every variant/size.
 */
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "destructive" | "tertiary";
  isLoading?: boolean;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary: "bg-neutral-900 text-white hover:bg-neutral-800 disabled:bg-neutral-400",
  secondary: "bg-white text-neutral-900 border border-neutral-300 hover:bg-neutral-50",
  destructive: "bg-red-600 text-white hover:bg-red-700 disabled:bg-red-300",
  tertiary: "bg-transparent text-neutral-900 hover:bg-neutral-100",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", isLoading, className, disabled, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          "min-h-11 w-full rounded-md px-4 py-2 text-sm font-medium transition-colors",
          "focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:outline-none",
          "disabled:cursor-not-allowed",
          VARIANT_CLASSES[variant],
          className,
        )}
        aria-busy={isLoading}
        {...props}
      >
        {isLoading ? "Please wait…" : children}
      </button>
    );
  },
);
Button.displayName = "Button";
