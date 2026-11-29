"use client";

import Link from "next/link";
import { useAuth } from "@school-os/api-client";
import {
  IconActivity,
  IconArrowRight,
  IconBuilding,
  IconChart,
  IconClipboardCheck,
  IconGraduation,
  IconPlus,
  IconPresentation,
  IconReceipt,
  IconSchool,
  IconUsers,
} from "@/components/ui/icons";
import { formatCount, formatInr } from "@/lib/format";
import { WelcomeArea } from "./welcome-area";
import { KpiCard } from "./kpi-card";
import { SetupChecklist, isSetupComplete } from "./setup-checklist";
import { QuickLaunch } from "./quick-launch";
import { TodaySnapshot } from "./today-snapshot";
import { ActivityTimeline } from "./activity-timeline";
import { useDashboardData } from "./use-dashboard-data";

/**
 * Dashboard (THERAY layout): hero -> KPI row -> main column (launch
 * checklist / today snapshot) + side column (quick launch, activity).
 * Every figure is real: module list totals and the Management Dashboard
 * summary - nothing is fabricated for display.
 */
export function DashboardView() {
  const { state } = useAuth();
  const { isLoading, counts, summary } = useDashboardData();

  const isSuperAdmin = state.status === "authenticated" && state.session.isSuperAdmin;
  const can = (permission: string) =>
    state.status === "authenticated" &&
    (state.session.isSuperAdmin || state.permissions.has(permission));

  const heroActions = (
    <>
      {isSuperAdmin ? (
        <Link
          href="/schools/new"
          className="bg-brand-gradient shadow-glow inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white transition hover:brightness-110"
        >
          <IconPlus size={17} strokeWidth={2.4} />
          Add school
        </Link>
      ) : (
        can("student:create") && (
          <Link
            href="/students/new"
            className="bg-brand-gradient shadow-glow inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white transition hover:brightness-110"
          >
            <IconPlus size={17} strokeWidth={2.4} />
            New admission
          </Link>
        )
      )}
      {can("report:read") && (
        <Link
          href="/reports"
          className="border-line-strong bg-surface text-ink shadow-card hover:bg-surface-2 inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition"
        >
          <IconChart size={17} />
          View reports
        </Link>
      )}
    </>
  );

  const studentCount = summary?.studentCount ?? counts.students;
  const teacherCount = summary?.teacherCount ?? counts.teachers;

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <WelcomeArea actions={heroActions} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          accent
          label="Students"
          value={formatCount(studentCount)}
          icon={IconGraduation}
          tone="blue"
          hint={`${formatCount(counts.parents)} parents linked`}
          href="/students"
          isLoading={isLoading}
        />
        <KpiCard
          label="Teachers"
          value={formatCount(teacherCount)}
          icon={IconPresentation}
          tone="violet"
          hint={`${formatCount(counts.subjects)} subjects offered`}
          href="/teachers"
          isLoading={isLoading}
        />
        {summary ? (
          <>
            <KpiCard
              label="Attendance today"
              value={
                summary.attendanceToday.rate === null ? "—" : `${summary.attendanceToday.rate}%`
              }
              icon={IconClipboardCheck}
              tone="emerald"
              hint={
                summary.attendanceToday.total > 0
                  ? `${summary.attendanceToday.present} of ${summary.attendanceToday.total} present`
                  : "Not marked yet today"
              }
              href="/attendance"
              isLoading={isLoading}
            />
            <KpiCard
              label="Fees collected"
              value={formatInr(Number(summary.totalCollected))}
              icon={IconReceipt}
              tone="magenta"
              hint={`${summary.outstandingInvoiceCount} invoices outstanding`}
              href="/finance/invoices"
              isLoading={isLoading}
            />
          </>
        ) : (
          <>
            <KpiCard
              label="Schools"
              value={formatCount(counts.schools)}
              icon={IconSchool}
              tone="magenta"
              hint="Tenants on the platform"
              href="/schools"
              isLoading={isLoading}
            />
            <KpiCard
              label="Branches"
              value={formatCount(counts.branches)}
              icon={IconBuilding}
              tone="emerald"
              hint={`${formatCount(counts.classes)} classes · ${formatCount(counts.sections)} sections`}
              href="/branches"
              isLoading={isLoading}
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="min-w-0 space-y-6 xl:col-span-2">
          {!isLoading && !isSetupComplete(counts) && <SetupChecklist counts={counts} />}
          {summary && <TodaySnapshot summary={summary} />}
          {!isLoading && isSetupComplete(counts) && !summary && (
            <section className="border-line bg-surface shadow-card rounded-3xl border p-6">
              <h2 className="text-ink text-lg font-extrabold tracking-tight">Academic structure</h2>
              <p className="text-ink-2 text-sm">Everything is set up — here is the shape of it.</p>
              <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {(
                  [
                    ["Sessions", counts.sessions, "/academic-sessions"],
                    ["Classes", counts.classes, "/classes"],
                    ["Sections", counts.sections, "/sections"],
                    ["Parents", counts.parents, "/parents"],
                  ] as const
                ).map(([label, value, href]) => (
                  <Link
                    key={label}
                    href={href}
                    className="border-line bg-surface-2 hover:border-brand/35 rounded-2xl border p-4 transition"
                  >
                    <dt className="text-ink-3 text-xs font-semibold">{label}</dt>
                    <dd className="tabular text-ink mt-1 text-2xl font-extrabold">
                      {formatCount(value)}
                    </dd>
                  </Link>
                ))}
              </dl>
            </section>
          )}
          {isLoading && (
            <div className="border-line bg-surface shadow-card h-72 rounded-3xl border">
              <div className="skeleton-shimmer m-6 h-6 w-48 rounded-lg" />
              <div className="skeleton-shimmer mx-6 h-4 w-72 rounded-lg" />
            </div>
          )}
          <section className="border-line bg-surface shadow-card rounded-3xl border p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-ink-3 flex items-center gap-2 text-[11px] font-bold tracking-[0.12em] uppercase">
                <IconActivity size={15} />
                Recent activity
              </h2>
              <Link
                href="/account/sessions"
                className="text-brand-ink flex items-center gap-1 text-xs font-bold hover:underline"
              >
                Active sessions <IconArrowRight size={13} />
              </Link>
            </div>
            <ActivityTimeline variant="grid" />
          </section>
        </div>

        <div className="min-w-0 space-y-6">
          <QuickLaunch />
          {isSuperAdmin && (
            <section className="bg-soft-gradient border-line rounded-3xl border p-5">
              <div className="flex items-start gap-3">
                <span className="border-line bg-surface text-brand-ink flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border">
                  <IconUsers size={19} />
                </span>
                <div>
                  <p className="text-ink text-sm font-bold">Invite your team</p>
                  <p className="text-ink-2 mt-0.5 text-xs">
                    Add school owners, admins and branch heads with the right roles.
                  </p>
                  <Link
                    href="/users/new"
                    className="text-brand-ink mt-2 inline-flex items-center gap-1 text-xs font-bold hover:underline"
                  >
                    Invite user <IconArrowRight size={13} />
                  </Link>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
