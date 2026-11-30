/**
 * Haphazard fork, List view (docs/haphazard/SPEC.md §1): the pure pieces.
 */

import { describe, expect, it } from "vitest"
import { relativeAge } from "@/lib/haphazard/relative-age"
import { listKeyIntent } from "@/lib/haphazard/list-keys"
import { resolveLayoutMode, DEFAULT_LAYOUT_MODE } from "@/components/haphazard/use-layout-mode"

const NOW = new Date("2026-11-30T12:00:00Z").getTime()
const ago = (ms: number) => new Date(NOW - ms)

describe("relativeAge", () => {
  it("is empty for missing or invalid dates", () => {
    expect(relativeAge(null, NOW)).toBe("")
    expect(relativeAge("not a date", NOW)).toBe("")
  })
  it("uses now / m / h / d inside a week", () => {
    expect(relativeAge(ago(30_000), NOW)).toBe("now")
    expect(relativeAge(ago(5 * 60_000), NOW)).toBe("5m")
    expect(relativeAge(ago(2 * 3_600_000), NOW)).toBe("2h")
    expect(relativeAge(ago(3 * 86_400_000), NOW)).toBe("3d")
  })
  it("falls back to a short date past a week, with the year only when it differs", () => {
    expect(relativeAge(new Date("2026-11-01T12:00:00Z"), NOW)).toBe("1 Nov")
    expect(relativeAge(new Date("2025-11-01T12:00:00Z"), NOW)).toBe("1 Nov 2025")
  })
  it("accepts ISO strings", () => {
    expect(relativeAge(ago(2 * 3_600_000).toISOString(), NOW)).toBe("2h")
  })
})

describe("listKeyIntent", () => {
  const base = { target: null, selectionCollapsed: true }

  it("j or k with the panel closed opens the first item", () => {
    expect(listKeyIntent({ ...base, key: "j", panelOpen: false })).toBe("open-first")
    expect(listKeyIntent({ ...base, key: "K", panelOpen: false })).toBe("open-first")
  })
  it("leaves j/k to upstream while the panel is open", () => {
    expect(listKeyIntent({ ...base, key: "j", panelOpen: true })).toBeNull()
    expect(listKeyIntent({ ...base, key: "k", panelOpen: true })).toBeNull()
  })
  it("o and e act only on an open item", () => {
    expect(listKeyIntent({ ...base, key: "o", panelOpen: true })).toBe("open-original")
    expect(listKeyIntent({ ...base, key: "e", panelOpen: true })).toBe("archive")
    expect(listKeyIntent({ ...base, key: "o", panelOpen: false })).toBeNull()
    expect(listKeyIntent({ ...base, key: "e", panelOpen: false })).toBeNull()
  })
  it("ignores keys while typing, with a live selection, or with a modifier", () => {
    expect(listKeyIntent({ ...base, key: "e", panelOpen: true, target: { tagName: "input" } })).toBeNull()
    expect(listKeyIntent({ ...base, key: "e", panelOpen: true, target: { isContentEditable: true } })).toBeNull()
    expect(listKeyIntent({ ...base, key: "e", panelOpen: true, selectionCollapsed: false })).toBeNull()
    expect(listKeyIntent({ ...base, key: "e", panelOpen: true, metaKey: true })).toBeNull()
    expect(listKeyIntent({ ...base, key: "j", panelOpen: false, ctrlKey: true })).toBeNull()
  })
  it("ignores unrelated keys", () => {
    expect(listKeyIntent({ ...base, key: "x", panelOpen: true })).toBeNull()
  })
})

describe("resolveLayoutMode", () => {
  it("defaults to cards for anything but an exact 'list'", () => {
    expect(DEFAULT_LAYOUT_MODE).toBe("cards")
    expect(resolveLayoutMode(null)).toBe("cards")
    expect(resolveLayoutMode("List")).toBe("cards")
    expect(resolveLayoutMode("list")).toBe("list")
  })
})
