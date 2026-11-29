import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BrandMark } from "./brand";
import { AuthThemeToggle } from "./auth-theme-toggle";

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("border-line bg-surface shadow-card rounded-2xl border p-6", className)}>
      {children}
    </div>
  );
}

/**
 * AuthLayout — the shared shell for every auth screen (login, forgot /
 * reset password, verify email, session expired, ...).
 *
 * THERAY "approved login" treatment: an atmospheric aurora canvas with a
 * starfield in dark mode, a soft spectrum wash in light mode, and a
 * frosted glass card. Mobile-first: single column, full-width form at the
 * Compact tier; the card simply narrows on larger viewports.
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
    <div className="bg-canvas relative isolate flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      {/* Aurora blobs */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="animate-float absolute -top-40 -left-32 h-[28rem] w-[28rem] rounded-full bg-[#2563eb] opacity-20 blur-[110px] dark:opacity-30" />
        <div className="animate-float absolute top-1/4 -right-40 h-[32rem] w-[32rem] rounded-full bg-[#7c3aed] opacity-20 blur-[120px] [animation-delay:-5s] dark:opacity-35" />
        <div className="animate-float absolute -bottom-48 left-1/4 h-[26rem] w-[26rem] rounded-full bg-[#e11d48] opacity-[0.12] blur-[120px] [animation-delay:-9s] dark:opacity-25" />
        {/* Starfield (dark only) */}
        <div className="absolute inset-0 hidden [background-image:radial-gradient(1px_1px_at_20px_30px,rgba(255,255,255,0.7),transparent),radial-gradient(1px_1px_at_120px_80px,rgba(255,255,255,0.5),transparent),radial-gradient(1px_1px_at_200px_150px,rgba(255,255,255,0.6),transparent),radial-gradient(1.5px_1.5px_at_300px_40px,rgba(255,255,255,0.45),transparent)] [background-size:340px_220px] opacity-60 dark:block" />
        {/* Light grid wash (light only) */}
        <div className="absolute inset-0 [background-image:linear-gradient(rgba(37,99,235,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(37,99,235,0.05)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)] [background-size:44px_44px] opacity-[0.5] dark:hidden" />
      </div>

      <div className="absolute top-5 right-5">
        <AuthThemeToggle />
      </div>

      <div className="animate-fade-up w-full max-w-[420px]">
        <div className="mb-7 flex flex-col items-center text-center">
          <BrandMark size={56} className="rounded-2xl" />
          <p className="text-ink-3 mt-4 text-sm font-semibold tracking-[0.18em] uppercase">
            School<span className="text-gradient">OS</span>
          </p>
          <h1 className="text-ink mt-3 text-[28px] leading-9 font-extrabold tracking-tight">
            {title}
          </h1>
          {subtitle && <p className="text-ink-2 mt-1.5 text-sm">{subtitle}</p>}
        </div>

        <div className="glass border-line shadow-pop rounded-3xl border p-6 sm:p-8">{children}</div>

        <p className="text-ink-3 mt-6 text-center text-xs">
          Secured by Supabase Auth · © {new Date().getFullYear()} School OS
        </p>
      </div>
    </div>
  );
}
