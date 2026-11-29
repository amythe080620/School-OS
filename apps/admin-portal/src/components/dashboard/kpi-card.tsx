import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { IconArrowUpRight, type IconComponent } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";

export type KpiTone = "blue" | "violet" | "magenta" | "emerald" | "amber";

const TONES: Record<KpiTone, string> = {
  blue: "bg-[#2563eb]/10 text-[#2563eb] dark:bg-[#3b82f6]/12 dark:text-[#93b4f5]",
  violet: "bg-[#7c3aed]/10 text-[#7c3aed] dark:bg-[#8b5cf6]/12 dark:text-[#b9a8f5]",
  magenta: "bg-[#db2777]/10 text-[#be185d] dark:bg-[#ec4899]/12 dark:text-[#f0a6c8]",
  emerald: "bg-[#059669]/10 text-[#047857] dark:bg-[#10b981]/12 dark:text-[#7dd3b0]",
  amber: "bg-[#d97706]/10 text-[#b45309] dark:bg-[#f59e0b]/12 dark:text-[#f2c77a]",
};

/**
 * KPI card - compact metric tile: small tinted icon + label, one clear
 * tabular value, a quiet footnote. Deliberately low-chrome so a row of
 * four reads calmly at laptop sizes (and at 125-150% display scaling).
 */
export function KpiCard({
  label,
  value,
  icon: Icon,
  tone = "blue",
  hint,
  href,
  isLoading = false,
}: {
  label: string;
  value: ReactNode;
  icon: IconComponent;
  tone?: KpiTone;
  hint?: ReactNode;
  href?: string;
  isLoading?: boolean;
}) {
  const body = (
    <>
      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
            TONES[tone],
          )}
        >
          <Icon size={16} />
        </span>
        <p className="text-ink-2 min-w-0 truncate text-[13px] font-medium">{label}</p>
        {href && (
          <IconArrowUpRight
            size={15}
            className="text-ink-3 ml-auto shrink-0 opacity-0 transition group-hover:opacity-100"
          />
        )}
      </div>
      {isLoading ? (
        <Skeleton className="h-7 w-20 rounded-md" />
      ) : (
        <p className="tabular text-ink text-[26px] leading-none font-bold tracking-tight">
          {value}
        </p>
      )}
      <p className="text-ink-3 truncate text-xs">{hint}</p>
    </>
  );

  const className = cn(
    "group flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card transition-colors duration-200",
    href && "hover:border-line-strong",
  );

  return href ? (
    <Link href={href} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
