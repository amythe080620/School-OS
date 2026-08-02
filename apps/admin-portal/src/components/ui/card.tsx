import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-lg border border-neutral-200 bg-white p-6 shadow-sm", className)}>
      {children}
    </div>
  );
}

/**
 * AuthLayout — the shared shell for every auth screen.
 * Mobile-first (05_UI_UX_DESIGN_SYSTEM.md Section 2): single-column,
 * centered, full-width form at the Compact tier; the Card simply narrows
 * on larger viewports rather than needing a separate layout.
 */
export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 py-12">
      <div className="w-full max-w-sm">
        <Card>
          <h1 className="text-xl font-semibold text-neutral-900">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-neutral-600">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </Card>
      </div>
    </div>
  );
}
