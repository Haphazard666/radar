"use client"

/**
 * Haphazard fork: Cards / List layout for the posts page (docs/haphazard/SPEC.md §1).
 *
 * A per-browser display preference, stored and hydrated exactly like upstream's
 * open mode (components/materials/use-open-mode.ts): the first render is always
 * the default so it matches the server, and the stored choice applies after mount.
 */

import { useCallback, useEffect, useState } from "react"
import { safeLocalGet, safeLocalSet } from "@/lib/safe-storage"

export type LayoutMode = "cards" | "list"
export const LAYOUT_MODE_KEY = "radar-layout-mode"
export const DEFAULT_LAYOUT_MODE: LayoutMode = "cards"

export function resolveLayoutMode(raw: string | null | undefined): LayoutMode {
  return raw === "list" ? "list" : DEFAULT_LAYOUT_MODE
}

export function useLayoutMode(): [LayoutMode, (next: LayoutMode) => void] {
  const [mode, setMode] = useState<LayoutMode>(DEFAULT_LAYOUT_MODE)

  useEffect(() => {
    // Post-hydration read, as in use-open-mode.ts.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(resolveLayoutMode(safeLocalGet(LAYOUT_MODE_KEY)))
  }, [])

  const setLayoutMode = useCallback((next: LayoutMode) => {
    setMode(next)
    safeLocalSet(LAYOUT_MODE_KEY, next)
  }, [])

  return [mode, setLayoutMode]
}
