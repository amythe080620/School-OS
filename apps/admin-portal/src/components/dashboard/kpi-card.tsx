import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { IconArrowUpRight, type IconComponent } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";

export type KpiTone = "blue" | "violet" | "magenta" | "emerald" | "amber";

const TONES: Record<KpiTone, string> = {
  blue: "bg-[#2563eb]/10 text-[#2563eb] dark:bg-[#3b82f6]/15 dark:text-[#93c5fd]",
  violet: "bg-[#7c3aed]/10 text-[#7c3aed] dark:bg-[#8b5cf6]/15 dark:text-[#c4b5fd]",
  magenta: "bg-[#e11d48]/10 text-[#e11d48] dark:bg-[#db2777]/15 dark:text-[#f9a8d4]",
  emerald: "bg-[#059669]/10 text-[#059669] dark:bg-[#10b981]/15 dark:text-[#6ee7b7]",
  amber: "bg-[#d97706]/10 text-[#d97706] dark:bg-[#f59e0b]/15 dark:text-[#fcd34d]",
};

/**
 * KPI card (THERAY metric tile): uppercase label, tinted icon chip,
 * large tabular value, footnote, optional link. `accent` adds the 3px
 * spectrum strip used for the headline metric.
 */
export function KpiCard({
  label,
  value,
  icon: Icon,
  tone = "blue",
  hint,
  href,
  accent = false,
  isLoading = false,
}: {
  label: string;
  value: ReactNode;
  icon: IconComponent;
  tone?: KpiTone;
  hint?: ReactNode;
  href?: string;
  accent?: boolean;
  isLoading?: boolean;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-ink-3 text-[11px] font-bold tracking-[0.1em] uppercase">{label}</p>
        <span
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105",
            TONES[tone],
          )}
        >
          <Icon size={20} />
        </span>
      </div>
      {isLoading ? (
        <Skeleton className="mt-3 h-9 w-24 rounded-lg" />
      ) : (
        <p className="tabular text-ink mt-2 text-[34px] leading-none font-extrabold tracking-tight">
          {value}
        </p>
      )}
      <div className="text-ink-3 mt-4 flex items-center justify-between gap-2 text-xs">
        <span className="min-w-0 truncate">{hint}</span>
        {href && (
          <IconArrowUpRight
            size={16}
            className="text-ink-3 group-hover:text-brand-ink shrink-0 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        )}
      </div>
    </>
  );

  const className = cn(
    "group block rounded-2xl border border-line bg-surface p-5 shadow-card transition-all duration-200",
    accent && "accent-top",
    href && "hover:-translate-y-0.5 hover:border-brand/35 hover:shadow-lift",
  );

  return href ? (
    <Link href={href} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
