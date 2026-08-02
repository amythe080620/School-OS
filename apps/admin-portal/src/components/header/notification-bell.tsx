"use client";

import { useState } from "react";
import { Sheet } from "@/components/ui/sheet";
import { EmptyState } from "@/components/ui/empty-state";

/**
 * Notification Bell (Task 1.10). The Communication Module's Notification
 * Event/Delivery Record entities (03_DATABASE_ARCHITECTURE.md
 * Section 3.8) don't exist yet - that's Phase 4
 * (07_PHASE_DEVELOPMENT_PLAN.md Section 27.4). This is the reusable
 * bell/dropdown shell, honestly showing an empty state rather than
 * fabricated notifications.
 */
export function NotificationBell() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Notifications"
        className="min-h-11 min-w-11 rounded-md text-neutral-600 hover:bg-neutral-100"
      >
        🔔
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Notifications" side="right">
        <EmptyState
          title="No notifications yet"
          message="Notifications will appear here once the Communication Module is available."
        />
      </Sheet>
    </>
  );
}
