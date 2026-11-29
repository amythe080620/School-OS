import Link from "next/link";
import type { DashboardSummary } from "@school-os/api-client";
import {
  IconArrowRight,
  IconClipboardCheck,
  IconMegaphone,
  IconReceipt,
} from "@/components/ui/icons";
import { formatInr } from "@/lib/format";

/**
 * Today snapshot - attendance and fee collection from the real Management
 * Dashboard summary (GET /v1/reports/dashboard). Only rendered for
 * school-scoped users, who are the ones the summary is computed for.
 */
function Ring({ percent }: { percent: number | null }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const value = percent ?? 0;
  return (
    <div className="relative h-28 w-28 shrink-0">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id="ring-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2563eb" />
            <stop offset="52%" stopColor="#7c3aed" />
            <stop offset="100%" stopColor="#e11d48" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="10" className="stroke-surface-3" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          stroke="url(#ring-gradient)"
          strokeDasharray={c}
          strokeDashoffset={c - (c * value) / 100}
          className="transition-[stroke-dashoffset] duration-1000"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="tabular text-ink text-2xl font-extrabold">
          {percent === null ? "—" : `${Math.round(percent)}%`}
        </span>
        <span className="text-ink-3 text-[10px] font-bold tracking-wider uppercase">present</span>
      </div>
    </div>
  );
}

export function TodaySnapshot({ summary }: { summary: DashboardSummary }) {
  const invoiced = Number(summary.totalInvoiced) || 0;
  const collected = Number(summary.totalCollected) || 0;
  const collectionRate = invoiced > 0 ? Math.min(100, (collected / invoiced) * 100) : 0;
  // The API already returns a 0-100 percentage (null when nothing is marked yet).
  const attendanceRate = summary.attendanceToday.rate;

  return (
    <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <div className="border-line bg-surface shadow-card rounded-3xl border p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-ink flex items-center gap-2 text-base font-extrabold tracking-tight">
            <IconClipboardCheck size={19} className="text-brand-ink" />
            Attendance today
          </h2>
          <Link href="/attendance" className="text-brand-ink text-xs font-bold hover:underline">
            Open
          </Link>
        </div>
        <div className="flex items-center gap-6">
          <Ring percent={attendanceRate} />
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-ink-3 text-xs">Present</dt>
              <dd className="tabular text-ink text-xl font-extrabold">
                {summary.attendanceToday.present}
              </dd>
            </div>
            <div>
              <dt className="text-ink-3 text-xs">Marked</dt>
              <dd className="tabular text-ink text-xl font-extrabold">
                {summary.attendanceToday.total}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="accent-top border-line bg-surface shadow-card rounded-3xl border p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-ink flex items-center gap-2 text-base font-extrabold tracking-tight">
            <IconReceipt size={19} className="text-brand-ink" />
            Fee collection
          </h2>
          <Link
            href="/finance/invoices"
            className="text-brand-ink flex items-center gap-1 text-xs font-bold hover:underline"
          >
            Invoices <IconArrowRight size={13} />
          </Link>
        </div>
        <p className="text-ink-3 text-[11px] font-bold tracking-[0.1em] uppercase">Collected</p>
        <p className="tabular text-ink mt-1 text-3xl font-extrabold tracking-tight">
          {formatInr(collected)}
        </p>
        <p className="text-ink-3 mt-1 text-xs">of {formatInr(invoiced)} invoiced</p>
        <div className="bg-surface-3 mt-4 h-2 overflow-hidden rounded-full">
          <div
            className="bg-brand-gradient h-full rounded-full transition-[width] duration-700"
            style={{ width: `${collectionRate}%` }}
          />
        </div>
        <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
          <span className="bg-warning-soft text-warning rounded-full px-2.5 py-1">
            {summary.outstandingInvoiceCount} outstanding
          </span>
          <span className="bg-info-soft text-info inline-flex items-center gap-1 rounded-full px-2.5 py-1">
            <IconMegaphone size={12} />
            {summary.announcementCount} announcements
          </span>
        </div>
      </div>
    </section>
  );
}
