import type { ReactNode } from "react";
import Link from "next/link";

/**
 * Public Layout (Task 1.10). For unauthenticated, non-auth-flow pages -
 * distinct from Task 1.7's AuthLayout (card.tsx), which is specifically
 * for the centered-card login/reset-password screen family. No page in
 * admin-portal consumes this yet (the app's only unauthenticated route is
 * "/", which redirects straight to /login) - built now as the reusable
 * shell Task 1.10 requires, ready for a future public-facing screen
 * (e.g., an onboarding-inquiry landing) without requiring a new layout
 * to be invented at that point.
 */
export function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-neutral-200 px-4 py-4">
        <Link href="/" className="text-lg font-semibold text-neutral-900">
          School OS
        </Link>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-neutral-200 px-4 py-4 text-center text-xs text-neutral-500">
        © {new Date().getFullYear()} School OS
      </footer>
    </div>
  );
}
