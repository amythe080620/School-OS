"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { IconArrowRight, IconSearch } from "@/components/ui/icons";
import { NAV_GROUPS, type NavItem } from "@/components/navigation/nav-config";
import { useNavAccess } from "@/components/navigation/use-nav-access";

/**
 * Global Search (Task 1.10) - a quick-jump command bar over every module
 * screen the signed-in user can access (Ctrl/Cmd + K). It searches the
 * real navigation (labels + keywords), so it is genuinely useful today
 * without inventing results; record-level search (Students, Staff, ...)
 * plugs in here once a cross-module search endpoint exists
 * (04_API_STANDARDS.md Section 13).
 */
interface Result {
  item: NavItem;
  group: string;
}

const MAX_RESULTS = 8;

export function GlobalSearch() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const { visibleGroups } = useNavAccess();

  const results = useMemo<Result[]>(() => {
    const all = visibleGroups(NAV_GROUPS).flatMap((group) =>
      group.items.map((item) => ({ item, group: group.label })),
    );
    const q = query.trim().toLowerCase();
    if (!q) return all.slice(0, MAX_RESULTS);
    return all
      .filter(({ item, group }) =>
        `${item.label} ${item.keywords ?? ""} ${group}`.toLowerCase().includes(q),
      )
      .slice(0, MAX_RESULTS);
  }, [query, visibleGroups]);

  // Ctrl/Cmd + K focuses the search from anywhere.
  useEffect(() => {
    function onKey(e: globalThis.KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  function go(result: Result | undefined) {
    if (!result) return;
    setOpen(false);
    setQuery("");
    inputRef.current?.blur();
    router.push(result.item.href);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(results[activeIndex]);
    } else if (e.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
    }
  }

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <div className="group relative">
        <IconSearch
          size={17}
          className="text-ink-3 group-focus-within:text-brand pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 transition-colors"
        />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label="Search modules"
          placeholder="Jump to students, attendance, fees…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className={cn(
            "border-line bg-surface-2 text-ink h-11 w-full rounded-xl border pr-16 pl-10 text-sm",
            "placeholder:text-ink-3 transition-[border-color,box-shadow,background-color] duration-150",
            "hover:border-line-strong focus-visible:border-brand focus-visible:bg-surface focus-visible:ring-brand/15 focus-visible:ring-4 focus-visible:outline-none",
          )}
        />
        <kbd className="border-line bg-surface text-ink-3 pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md border px-1.5 py-0.5 font-mono text-[10.5px] font-semibold sm:block">
          Ctrl K
        </kbd>
      </div>

      {open && (
        <div
          id={listId}
          role="listbox"
          className="animate-fade-up border-line bg-elevated shadow-pop absolute z-40 mt-2 w-full overflow-hidden rounded-2xl border p-1.5"
        >
          {results.length === 0 ? (
            <p className="text-ink-3 px-3 py-6 text-center text-sm">No module matches “{query}”.</p>
          ) : (
            <>
              <p className="text-ink-3 px-3 pt-1.5 pb-1 text-[10.5px] font-bold tracking-[0.14em] uppercase">
                {query ? "Results" : "Quick jump"}
              </p>
              {results.map((result, i) => {
                const Icon = result.item.icon;
                const active = i === activeIndex;
                return (
                  <button
                    key={result.item.href}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onMouseEnter={() => setActiveIndex(i)}
                    onClick={() => go(result)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors",
                      active ? "bg-brand-soft text-ink" : "text-ink-2",
                    )}
                  >
                    <span
                      className={cn(
                        "border-line flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border",
                        active ? "bg-brand-gradient border-transparent text-white" : "bg-surface-2",
                      )}
                    >
                      <Icon size={16} />
                    </span>
                    <span className="flex-1 font-semibold">{result.item.label}</span>
                    <span className="text-ink-3 text-xs">{result.group}</span>
                    {active && <IconArrowRight size={15} className="text-brand-ink" />}
                  </button>
                );
              })}
            </>
          )}
        </div>
      )}
    </div>
  );
}
