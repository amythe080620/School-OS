"use client";

import { useState, useEffect } from "react";

/**
 * Search Box (Task 1.10, 05_UI_UX_DESIGN_SYSTEM.md Section 24). Debounced
 * controlled input - the parent supplies onSearch, called after the user
 * pauses typing rather than on every keystroke, consistent with
 * 04_API_STANDARDS.md Section 13's Search Standards (search remains
 * subject to the same rate-limiting standards as any other endpoint -
 * debouncing here reduces unnecessary request volume against that
 * budget).
 */
export function SearchBox({
  placeholder = "Search…",
  onSearch,
  debounceMs = 300,
}: {
  placeholder?: string;
  onSearch: (query: string) => void;
  debounceMs?: number;
}) {
  const [value, setValue] = useState("");

  useEffect(() => {
    const timeout = setTimeout(() => onSearch(value), debounceMs);
    return () => clearTimeout(timeout);
  }, [value, debounceMs, onSearch]);

  return (
    <div className="relative">
      <label htmlFor="search-box" className="sr-only">
        {placeholder}
      </label>
      <input
        id="search-box"
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        className="min-h-11 w-full rounded-md border border-neutral-300 px-3 py-2 pl-9 text-sm focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:outline-none"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400"
      >
        🔍
      </span>
    </div>
  );
}
