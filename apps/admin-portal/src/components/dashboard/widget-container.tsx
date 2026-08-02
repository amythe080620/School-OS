import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

/**
 * Dashboard Cards Container / Widget Area (Task 1.10). A generic grid
 * container - no business widget is fabricated to fill it
 * ("Do NOT implement business widgets"). Renders Empty Widget State by
 * default; a future module registers real widgets here once one exists.
 */
export function WidgetContainer({ widgets = [] }: { widgets?: ReactNode[] }) {
  if (widgets.length === 0) {
    return (
      <Card>
        <EmptyWidgetState />
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {widgets.map((widget, i) => (
        <Card key={i}>{widget}</Card>
      ))}
    </div>
  );
}

/** Empty Widget State (Task 1.10's explicit requirement) - reuses the canonical EmptyState per its own documented principle. */
export function EmptyWidgetState() {
  return (
    <EmptyState
      title="No widgets yet"
      message="Dashboard widgets will appear here as Business Modules are built."
    />
  );
}
