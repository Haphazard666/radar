/**
 * @vitest-environment jsdom
 */

/**
 * Haphazard fork, List view rows (docs/haphazard/SPEC.md §1).
 */

import { describe, expect, it, vi, afterEach } from "vitest"
import { render, screen, fireEvent, cleanup, act } from "@testing-library/react"
import { renderHook } from "@testing-library/react"
import { MaterialsListView } from "@/components/haphazard/materials-list-view"
import { LAYOUT_MODE_KEY, useLayoutMode } from "@/components/haphazard/use-layout-mode"
import type { FeedMaterial, RenderItem } from "@/lib/feed-utils"

vi.mock("@/components/materials/material-feedback-buttons", () => ({
  MaterialFeedbackButtons: ({ onFeedbackSubmitted }: { onFeedbackSubmitted?: (t: "LIKE" | "DISLIKE") => void }) => (
    <button type="button" onClick={() => onFeedbackSubmitted?.("DISLIKE")}>dislike</button>
  ),
}))

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  localStorage.clear()
})

function material(id: string, over: Partial<FeedMaterial> = {}): FeedMaterial {
  return {
    id,
    title: `Post ${id}`,
    url: `https://example.com/${id}`,
    content: "",
    publishedAt: new Date(Date.now() - 2 * 3_600_000),
    createdAt: new Date().toISOString(),
    thumbnailUrl: `https://example.com/${id}.jpg`,
    mediaUrls: [],
    aiEvaluation: "APPROVED",
    aiConfidence: 1,
    aiReasoning: null,
    userStatus: "NEW",
    feed: { id: "f1", name: "Example Feed", type: "RSS" },
    ...over,
  } as FeedMaterial
}

function postItem(m: FeedMaterial): RenderItem {
  return { type: "material", key: m.id, material: m, date: 0 }
}

function setup(items: RenderItem[], selected: { kind: "post" | "story"; id: string } | null = null) {
  const props = {
    onOpen: vi.fn(),
    onArchive: vi.fn(),
    onRestore: vi.fn(),
    onStoryArchive: vi.fn(),
    onStoryRestore: vi.fn(),
  }
  render(<MaterialsListView items={items} selected={selected} {...props} />)
  return props
}

describe("MaterialsListView", () => {
  it("renders one row per item with title, source and compact age", () => {
    setup([postItem(material("a")), postItem(material("b"))])
    const rows = screen.getAllByRole("button", { name: /Post [ab]/ })
    expect(rows).toHaveLength(2)
    expect(screen.getAllByText("Example Feed")).toHaveLength(2)
    expect(screen.getAllByText("2h")).toHaveLength(2)
  })

  it("marks the open item and keeps rows from counting as outside the panel", () => {
    setup([postItem(material("a")), postItem(material("b"))], { kind: "post", id: "b" })
    const row = document.querySelector('[data-list-row="post:b"]')!
    expect(row.getAttribute("aria-current")).toBe("true")
    expect(row.hasAttribute("data-peek-keep-open")).toBe(true)
    expect(document.querySelector('[data-list-row="post:a"]')!.getAttribute("aria-current")).toBeNull()
  })

  it("with the panel open, shows actions only on the open row (others on hover)", () => {
    setup([postItem(material("a")), postItem(material("b"))], { kind: "post", id: "b" })
    const actions = (id: string) =>
      document.querySelector(`[data-list-row="post:${id}"] [data-list-row-actions]`)!.className
    expect(actions("b")).toMatch(/\bflex\b/)
    expect(actions("b")).not.toMatch(/\bhidden\b/)
    expect(actions("a")).toMatch(/\bhidden\b/)
  })

  it("with the panel closed, every row shows its actions", () => {
    setup([postItem(material("a"))])
    const cls = document.querySelector("[data-list-row-actions]")!.className
    expect(cls).not.toMatch(/\bhidden\b/)
  })

  it("opens the side panel on click and on Enter", () => {
    const props = setup([postItem(material("a"))])
    const row = document.querySelector('[data-list-row="post:a"]') as HTMLElement
    fireEvent.click(row)
    expect(props.onOpen).toHaveBeenCalledWith("post", "a", row)
    fireEvent.keyDown(row, { key: "Enter" })
    expect(props.onOpen).toHaveBeenCalledTimes(2)
  })

  it("action buttons never also open the row", () => {
    const props = setup([postItem(material("a"))])
    fireEvent.click(screen.getByRole("button", { name: "Archive" }))
    expect(props.onArchive).toHaveBeenCalledWith("a")
    expect(props.onOpen).not.toHaveBeenCalled()
  })

  it("shows Restore for an archived post", () => {
    const props = setup([postItem(material("a", { userStatus: "ARCHIVED" }))])
    fireEvent.click(screen.getByRole("button", { name: "Restore" }))
    expect(props.onRestore).toHaveBeenCalledWith("a")
  })

  it("archives after a Dislike, with the card's delay", () => {
    vi.useFakeTimers()
    const props = setup([postItem(material("a"))])
    fireEvent.click(screen.getByText("dislike"))
    expect(props.onArchive).not.toHaveBeenCalled()
    act(() => {
      vi.advanceTimersByTime(450)
    })
    expect(props.onArchive).toHaveBeenCalledWith("a")
  })

  it("renders a story group with its source count and archives all of its posts", () => {
    const members = [material("a"), material("b")]
    const story = {
      id: "s1",
      title: "A story",
      summary: "",
      rubrics: [],
      sourceUrls: [],
      status: "ACTIVE",
      version: 1,
      createdAt: new Date().toISOString(),
      _count: { materials: 2, inboxItems: 1 },
    }
    const props = setup([{ type: "story", key: "s1", story: { story, materials: members }, date: 0 } as RenderItem])
    expect(screen.getByText("3 sources")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Archive all" }))
    expect(props.onStoryArchive).toHaveBeenCalledWith(["a", "b"], "s1")
    fireEvent.click(document.querySelector('[data-list-row="story:s1"]')!)
    expect(props.onOpen).toHaveBeenCalledWith("story", "s1", expect.anything())
  })

  it("drops the thumbnail when the image fails to load", () => {
    setup([postItem(material("a"))])
    const img = document.querySelector("img")!
    fireEvent.error(img)
    expect(document.querySelector("img")).toBeNull()
    // The slot stays, so titles keep their alignment: the source's initial.
    expect(document.querySelector("[data-list-thumb-placeholder]")?.textContent).toBe("E")
  })
})

describe("useLayoutMode", () => {
  it("starts as cards, applies a stored 'list' after mount, and persists changes", () => {
    localStorage.setItem(LAYOUT_MODE_KEY, "list")
    const { result } = renderHook(() => useLayoutMode())
    expect(result.current[0]).toBe("list")
    act(() => result.current[1]("cards"))
    expect(result.current[0]).toBe("cards")
    expect(localStorage.getItem(LAYOUT_MODE_KEY)).toBe("cards")
  })
})
