import type { FormHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Form (Task 1.10, 05_UI_UX_DESIGN_SYSTEM.md Section 17: "single-column
 * at Compact tier, grouped into logical sections"). A thin structural
 * wrapper - Input/Label/FieldError (Task 1.7) and Select (this task)
 * remain the actual field primitives; Form only fixes consistent
 * vertical spacing and section grouping so every screen's form looks and
 * behaves the same without re-deriving spacing values per screen.
 */
export function Form({ className, ...props }: FormHTMLAttributes<HTMLFormElement>) {
  return <form className={cn("space-y-4", className)} noValidate {...props} />;
}

export function FormSection({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="space-y-4">
      {title && <h3 className="text-sm font-medium text-neutral-900">{title}</h3>}
      {children}
    </div>
  );
}

export function FormField({ children }: { children: ReactNode }) {
  return <div className="space-y-1.5">{children}</div>;
}
