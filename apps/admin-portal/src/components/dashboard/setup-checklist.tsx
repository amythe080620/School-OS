import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  IconArrowRight,
  IconBook,
  IconBuilding,
  IconCalendar,
  IconCheck,
  IconGraduation,
  IconGrid,
  IconLayers,
  IconPresentation,
  IconSchool,
  IconSparkles,
  type IconComponent,
} from "@/components/ui/icons";
import type { DashboardCounts } from "./use-dashboard-data";

/**
 * Launch checklist - walks a new tenant through the real academic setup
 * chain (MVP_PRODUCTION_HANDOVER.md Section 7: School -> Branch ->
 * Session -> Class -> Section -> Subject -> Teacher -> Student). Each
 * step's state comes from that module's actual record count.
 */
interface Step {
  key: keyof DashboardCounts;
  label: string;
  description: string;
  href: string;
  listHref: string;
  icon: IconComponent;
}

const STEPS: Step[] = [
  {
    key: "schools",
    label: "Create a school",
    description: "Your tenant: name, code and contact",
    href: "/schools/new",
    listHref: "/schools",
    icon: IconSchool,
  },
  {
    key: "branches",
    label: "Add a branch",
    description: "Campuses that run day-to-day operations",
    href: "/branches/new",
    listHref: "/branches",
    icon: IconBuilding,
  },
  {
    key: "sessions",
    label: "Open an academic session",
    description: "The academic year everything belongs to",
    href: "/academic-sessions/new",
    listHref: "/academic-sessions",
    icon: IconCalendar,
  },
  {
    key: "classes",
    label: "Set up classes",
    description: "Grades like Class 1 - Class 12",
    href: "/classes/new",
    listHref: "/classes",
    icon: IconLayers,
  },
  {
    key: "sections",
    label: "Create sections",
    description: "Divisions such as A, B, C per class",
    href: "/sections/new",
    listHref: "/sections",
    icon: IconGrid,
  },
  {
    key: "subjects",
    label: "Add subjects",
    description: "What is taught in each class",
    href: "/subjects/new",
    listHref: "/subjects",
    icon: IconBook,
  },
  {
    key: "teachers",
    label: "Onboard teachers",
    description: "Staff profiles and subject mapping",
    href: "/teachers/new",
    listHref: "/teachers",
    icon: IconPresentation,
  },
  {
    key: "students",
    label: "Admit students",
    description: "Admissions with auto admission numbers",
    href: "/students/new",
    listHref: "/students",
    icon: IconGraduation,
  },
];

export function isSetupComplete(counts: DashboardCounts): boolean {
  return STEPS.every((step) => (counts[step.key] ?? 0) > 0);
}

export function SetupChecklist({ counts }: { counts: DashboardCounts }) {
  const doneCount = STEPS.filter((step) => (counts[step.key] ?? 0) > 0).length;
  const nextIndex = STEPS.findIndex((step) => (counts[step.key] ?? 0) === 0);
  const percent = Math.round((doneCount / STEPS.length) * 100);

  return (
    <section className="border-line bg-surface shadow-card rounded-2xl border">
      <div className="border-line flex flex-col gap-3 border-b px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex items-start gap-3.5">
          <span className="bg-brand-soft text-brand-ink flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
            <IconSparkles size={17} />
          </span>
          <div>
            <h2 className="text-ink text-[15px] font-bold tracking-tight">Launch checklist</h2>
            <p className="text-ink-2 text-[13px]">
              Set up your school in {STEPS.length} steps — each unlocks the next module.
            </p>
          </div>
        </div>
        <div className="min-w-[180px]">
          <div className="text-ink-2 flex items-baseline justify-between text-xs font-semibold">
            <span>
              <span className="tabular text-ink text-sm font-bold">{doneCount}</span> of{" "}
              {STEPS.length} done
            </span>
            <span className="tabular text-brand-ink">{percent}%</span>
          </div>
          <div className="bg-surface-3 mt-1.5 h-1.5 overflow-hidden rounded-full">
            <div
              className="bg-brand-gradient h-full rounded-full transition-[width] duration-700"
              style={{ width: `${Math.max(percent, 4)}%` }}
            />
          </div>
        </div>
      </div>

      <ol className="bg-line grid grid-cols-1 gap-px overflow-hidden rounded-b-3xl sm:grid-cols-2">
        {STEPS.map((step, index) => {
          const count = counts[step.key];
          const done = (count ?? 0) > 0;
          const isNext = index === nextIndex;
          const Icon = step.icon;
          return (
            <li key={step.key} className="bg-surface">
              <Link
                href={done ? step.listHref : step.href}
                className={cn(
                  "group flex h-full items-center gap-3 px-4 py-3 transition-colors sm:px-5",
                  isNext ? "bg-brand-soft/60 hover:bg-brand-soft" : "hover:bg-surface-2",
                )}
              >
                <span
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-sm font-bold",
                    done
                      ? "bg-success-soft text-success border-transparent"
                      : isNext
                        ? "bg-brand-gradient border-transparent text-white"
                        : "border-line bg-surface-2 text-ink-3",
                  )}
                >
                  {done ? <IconCheck size={15} strokeWidth={2.6} /> : <Icon size={15} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "truncate text-[13px] font-semibold",
                      done ? "text-ink-2" : "text-ink",
                    )}
                  >
                    <span className="text-ink-3 tabular mr-1.5">{index + 1}.</span>
                    {step.label}
                  </p>
                  <p className="text-ink-3 truncate text-xs">{step.description}</p>
                </div>
                {done ? (
                  <span className="tabular bg-surface-3 text-ink-2 shrink-0 rounded-full px-2.5 py-1 text-xs font-bold">
                    {count}
                  </span>
                ) : (
                  <span
                    className={cn(
                      "flex shrink-0 items-center gap-1 text-xs font-bold",
                      isNext ? "text-brand-ink" : "text-ink-3 group-hover:text-brand-ink",
                    )}
                  >
                    {isNext ? "Start" : "Add"}
                    <IconArrowRight size={14} className="transition group-hover:translate-x-0.5" />
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
