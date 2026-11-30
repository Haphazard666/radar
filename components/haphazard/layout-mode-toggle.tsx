"use client"

/**
 * Haphazard fork: the Cards / List toggle (docs/haphazard/SPEC.md §1). Same
 * shape and states as upstream's OpenModeToggle so the two sit together.
 */

import { LayoutGrid, List } from "lucide-react"
import { cn } from "@/lib/utils"
import type { LayoutMode } from "./use-layout-mode"

export function LayoutModeToggle({
  value,
  onChange,
  className,
}: {
  value: LayoutMode
  onChange: (next: LayoutMode) => void
  className?: string
}) {
  const isList = value === "list"
  const Icon = isList ? List : LayoutGrid

  return (
    <button
      type="button"
      aria-pressed={isList}
      aria-label="List view"
      title={isList ? "Switch to cards" : "Switch to list"}
      onClick={() => onChange(isList ? "cards" : "list")}
      className={cn(
        "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-sm transition-colors duration-150 ease-[var(--ease-snap)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/55 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0",
        isList
          ? "bg-primary-subtle text-primary-emphasis hover:bg-primary-subtle/70"
          : "text-muted-foreground ring-1 ring-inset ring-border hover:bg-accent hover:text-foreground",
        className
      )}
    >
      <Icon className="h-[16px] w-[16px]" aria-hidden="true" />
    </button>
  )
}
