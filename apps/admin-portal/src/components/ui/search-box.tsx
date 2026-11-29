"use client";

import { useState, useEffect, useId } from "react";
import { cn } from "@/lib/utils";
import { IconSearch } from "./icons";

/**
 * Search Box (Task 1.10, 05_UI_UX_DESIGN_SYSTEM.md Section 24). Debounced
 * controlled input - the parent supplies onSearch, called after the user
 * pauses typing rather than on every keystroke (04_API_STANDARDS.md
 * Section 13's rate-limit budget).
 */
export function SearchBox({
  placeholder = "Search…",
  onSearch,
  debounceMs = 300,
  className,
}: {
  placeholder?: string;
  onSearch: (query: string) => void;
  debounceMs?: number;
  className?: string;
}) {
  const [value, setValue] = useState("");
  // Unique per instance - the header search and a list screen's search
  // render on the same page and must not share an id.
  const id = useId();

  useEffect(() => {
    const timeout = setTimeout(() => onSearch(value), debounceMs);
    return () => clearTimeout(timeout);
  }, [value, debounceMs, onSearch]);

  return (
    <div className={cn("group relative", className)}>
      <label htmlFor={id} className="sr-only">
        {placeholder}
      </label>
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        className={cn(
          "border-line-strong bg-surface text-ink dark:bg-rail min-h-11 w-full rounded-xl border py-2 pr-3 pl-10 text-sm",
          "placeholder:text-ink-3 hover:border-ink-3/60 transition-[border-color,box-shadow] duration-150",
          "focus-visible:border-brand focus-visible:ring-brand/15 focus-visible:ring-4 focus-visible:outline-none",
        )}
      />
      <IconSearch
        size={17}
        className="text-ink-3 group-focus-within:text-brand pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 transition-colors"
      />
    </div>
  );
}
