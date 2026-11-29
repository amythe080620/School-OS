import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { DashboardView } from "@/components/dashboard/dashboard-view";

/**
 * Dashboard (Task 1.10, redesigned). The hero, KPI row, launch checklist,
 * today snapshot, quick launch and activity feed live in DashboardView -
 * all driven by real API data.
 */
export default function DashboardPage() {
  return (
    <DashboardLayout>
      <DashboardView />
    </DashboardLayout>
  );
}
