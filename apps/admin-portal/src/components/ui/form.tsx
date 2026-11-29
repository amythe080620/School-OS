import type { FormHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Form (Task 1.10, 05_UI_UX_DESIGN_SYSTEM.md Section 17: "single-column
 * at Compact tier, grouped into logical sections"). A thin structural
 * wrapper - Input/Label/FieldError and Select remain the actual field
 * primitives; Form only fixes consistent vertical spacing and section
 * grouping so every screen's form looks and behaves the same.
 */
export function Form({ className, ...props }: FormHTMLAttributes<HTMLFormElement>) {
  return <form className={cn("space-y-5", className)} noValidate {...props} />;
}

export function FormSection({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="space-y-4">
      {title && (
        <h3 className="text-ink-3 flex items-center gap-2 text-xs font-bold tracking-[0.08em] uppercase">
          <span aria-hidden="true" className="bg-brand-gradient h-3.5 w-1 rounded-full" />
          {title}
        </h3>
      )}
      {children}
    </div>
  );
}

export function FormField({ children }: { children: ReactNode }) {
  return <div className="space-y-1.5">{children}</div>;
}
