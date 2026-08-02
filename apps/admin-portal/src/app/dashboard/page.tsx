import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { WelcomeArea } from "@/components/dashboard/welcome-area";
import { QuickActions } from "@/components/navigation/quick-actions";
import { WidgetContainer } from "@/components/dashboard/widget-container";
import { ActivityTimeline } from "@/components/dashboard/activity-timeline";
import { Card } from "@/components/ui/card";

/**
 * Dashboard (Task 1.10). This IS the "Dashboard Shell" the task requires
 * - a real, complete, working container - with zero business widgets
 * inside it, per "Do NOT implement business widgets." QuickActions
 * receives no actions (renders nothing) since no business action exists
 * yet to shortcut to.
 */
export default function DashboardPage() {
  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6 p-4 py-8">
        <WelcomeArea />
        <QuickActions />

        <section aria-labelledby="widgets-heading">
          <h2 id="widgets-heading" className="mb-3 text-base font-medium text-neutral-900">
            Overview
          </h2>
          <WidgetContainer />
        </section>

        <section aria-labelledby="activity-heading">
          <h2 id="activity-heading" className="mb-3 text-base font-medium text-neutral-900">
            Recent Activity
          </h2>
          <Card>
            <ActivityTimeline />
          </Card>
        </section>
      </div>
    </DashboardLayout>
  );
}
