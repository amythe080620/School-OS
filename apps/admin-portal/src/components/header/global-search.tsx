"use client";

import { useState } from "react";
import { SearchBox } from "@/components/ui/search-box";
import { EmptyState } from "@/components/ui/empty-state";

/**
 * Global Search (Task 1.10). Genuinely functional SearchBox UI, but
 * honestly NOT wired to a real data source - no searchable business
 * entity (Student, Staff, etc.) exists yet, and fabricating a fake
 * result set would violate "Do NOT implement business widgets" in
 * spirit even though Search itself isn't a widget. The dropdown always
 * shows an honest "not yet available" state rather than empty results
 * that look like a broken search. Once a real module exists with a
 * searchable resource (04_API_STANDARDS.md Section 13's Search
 * Standards), its results are wired in here - this component's job is
 * done: it's the reusable shell "every future page plugs into."
 */
export function GlobalSearch() {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative w-full max-w-sm">
      <SearchBox placeholder="Search…" onSearch={(query) => setOpen(query.length > 0)} />
      {open && (
        <div className="absolute z-30 mt-2 w-full rounded-md border border-neutral-200 bg-white p-2 shadow-lg">
          <EmptyState
            title="Search isn't available yet"
            message="Search will cover Schools, Staff, and Students as those modules are built."
          />
        </div>
      )}
    </div>
  );
}
