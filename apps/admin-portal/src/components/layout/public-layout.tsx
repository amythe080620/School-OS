import type { ReactNode } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/ui/brand";

/**
 * Public Layout (Task 1.10). For unauthenticated, non-auth-flow pages -
 * distinct from AuthLayout (card.tsx), which is specifically for the
 * centered-card login/reset-password screen family.
 */
export function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="bg-canvas flex min-h-screen flex-col">
      <header className="glass border-line sticky top-0 z-30 border-b px-4 py-3 sm:px-8">
        <Link href="/" aria-label="School OS home">
          <BrandLogo subtitle="School management" />
        </Link>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-line text-ink-3 border-t px-4 py-5 text-center text-xs">
        © {new Date().getFullYear()} School OS
      </footer>
    </div>
  );
}
