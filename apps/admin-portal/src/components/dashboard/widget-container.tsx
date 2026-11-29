import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

/**
 * Dashboard Cards Container / Widget Area (Task 1.10). A generic grid
 * container; renders the Empty Widget State when given no widgets.
 */
export function WidgetContainer({ widgets = [] }: { widgets?: ReactNode[] }) {
  if (widgets.length === 0) {
    return <EmptyWidgetState />;
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {widgets.map((widget, i) => (
        <Card key={i}>{widget}</Card>
      ))}
    </div>
  );
}

/** Empty Widget State (Task 1.10's explicit requirement) - reuses the canonical EmptyState. */
export function EmptyWidgetState() {
  return (
    <EmptyState
      title="No widgets yet"
      message="Dashboard widgets will appear here as Business Modules are built."
    />
  );
}
