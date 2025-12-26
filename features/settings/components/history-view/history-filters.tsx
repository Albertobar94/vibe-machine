"use client";

import { Filter } from "lucide-react";

import { cn } from "@/lib/utils";

export type FilterType = "all" | "liked" | "disliked" | "missing";

interface HistoryFiltersProps {
  filter: FilterType;
  onFilterChange: (filter: FilterType) => void;
}

export function HistoryFilters({ filter, onFilterChange }: HistoryFiltersProps) {
  const filters: FilterType[] = ["all", "liked", "disliked", "missing"];

  return (
    <div
      className="flex flex-shrink-0 items-center gap-2 border-b p-4 border-theme"
      role="group"
      aria-label="Filter options"
    >
      <Filter className="h-4 w-4 text-theme-muted" />
      {filters.map((f) => (
        <button
          key={f}
          onClick={() => onFilterChange(f)}
          className={cn(
            "rounded-full px-3 py-1.5 text-xs font-medium ring-theme-primary transition-colors focus:outline-none focus:ring-2",
            filter === f ? "text-black bg-theme-primary-solid" : "bg-white/5 text-theme-muted"
          )}
          aria-pressed={filter === f}
        >
          {f.charAt(0).toUpperCase() + f.slice(1)}
        </button>
      ))}
    </div>
  );
}
