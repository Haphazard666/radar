"use client"

/**
 * Haphazard fork: the List view (docs/haphazard/SPEC.md §1).
 *
 * Renders the same items as upstream's card grid, as compact rows. Opening an
 * item always goes through the side panel (`onOpen`); the row for the open item
 * is highlighted. Rows carry `data-peek-keep-open` so a click on one switches the
 * panel instead of counting as a click outside it (see peek-panel.tsx).
 */

import { memo, useEffect, useRef, useState } from "react"
import { Archive, ArchiveRestore, ExternalLink, Layers } from "lucide-react"
import { Button } from "@/components/ui/button"
import { MaterialFeedbackButtons } from "@/components/materials/material-feedback-buttons"
import { cardGalleryImages, storyGalleryImages, storyLeadMaterial } from "@/lib/media-urls"
import { isAuxNewTab, isNewTabClick } from "@/lib/peek/click"
import { relativeAge } from "@/lib/haphazard/relative-age"
import type { FeedMaterial, RenderItem } from "@/lib/feed-utils"
import { cn } from "@/lib/utils"

type Kind = "post" | "story"

export type ListSelection = { kind: Kind; id: string } | null

interface MaterialsListViewProps {
  items: RenderItem[]
  selected: ListSelection
  onOpen: (kind: Kind, id: string, origin: HTMLElement | null) => void
  onArchive: (id: string) => Promise<unknown> | unknown
  onRestore: (id: string) => Promise<unknown> | unknown
  onStoryArchive: (materialIds: string[], storyId: string) => Promise<unknown> | unknown
  onStoryRestore: (materialIds: string[], storyId: string) => Promise<unknown> | unknown
}

/** `data-list-row` value; also what the keyboard scroll-into-view looks up. */
export function listRowKey(kind: Kind, id: string): string {
  return `${kind}:${id}`
}

export function MaterialsListView({
  items,
  selected,
  onOpen,
  onArchive,
  onRestore,
  onStoryArchive,
  onStoryRestore,
}: MaterialsListViewProps) {
  const listRef = useRef<HTMLUListElement>(null)
  const selectedKey = selected ? listRowKey(selected.kind, selected.id) : null
  // With the panel open the list is narrow: row actions appear on hover, focus,
  // or the open row, so the source name keeps its room.
  const narrow = !!selected

  // Keep the open item visible when j/k (or an archive) moves the panel on.
  useEffect(() => {
    if (!selectedKey || !listRef.current) return
    const escaped =
      typeof CSS !== "undefined" && typeof CSS.escape === "function"
        ? CSS.escape(selectedKey)
        : selectedKey.replace(/["\\]/g, "\\$&")
    const row = listRef.current.querySelector<HTMLElement>(`[data-list-row="${escaped}"]`)
    if (row && typeof row.scrollIntoView === "function") row.scrollIntoView({ block: "nearest" })
  }, [selectedKey])

  return (
    <ul ref={listRef} className="surface-card divide-y divide-hairline rounded-xl" aria-label="Posts">
      {items.map((item) => {
        if (item.type === "story") {
          const { story, materials } = item.story
          const lead = storyLeadMaterial(materials) ?? materials[0]
          const ids = materials.map((m) => m.id)
          const allArchived = materials.length > 0 && materials.every((m) => m.userStatus === "ARCHIVED")
          return (
            <ListRow
              key={item.key}
              kind="story"
              id={story.id}
              title={story.title}
              thumbnail={storyGalleryImages([lead, ...materials.filter((m) => m !== lead)]).images[0] ?? null}
              meta={`${(story._count?.materials ?? materials.length) + (story._count?.inboxItems ?? 0)} sources`}
              date={lead?.publishedAt ?? lead?.createdAt ?? story.createdAt}
              selected={selectedKey === listRowKey("story", story.id)}
              narrow={narrow}
              archived={allArchived}
              onOpen={onOpen}
              onArchive={() => onStoryArchive(ids, story.id)}
              onRestore={() => onStoryRestore(ids, story.id)}
            />
          )
        }
        const m = item.material
        return (
          <ListRow
            key={item.key}
            kind="post"
            id={m.id}
            title={m.title}
            thumbnail={cardGalleryImages(m)[0] ?? null}
            meta={m.feed.name}
            date={m.publishedAt ?? m.createdAt}
            selected={selectedKey === listRowKey("post", m.id)}
            narrow={narrow}
            archived={m.userStatus === "ARCHIVED"}
            material={m}
            onOpen={onOpen}
            onArchive={() => onArchive(m.id)}
            onRestore={() => onRestore(m.id)}
          />
        )
      })}
    </ul>
  )
}

interface ListRowProps {
  kind: Kind
  id: string
  title: string
  thumbnail: string | null
  meta: string
  date: Date | string | null
  selected: boolean
  narrow: boolean
  archived: boolean
  /** Posts only: feedback buttons and the original URL. */
  material?: FeedMaterial
  onOpen: (kind: Kind, id: string, origin: HTMLElement | null) => void
  onArchive: () => Promise<unknown> | unknown
  onRestore: () => Promise<unknown> | unknown
}

const ListRow = memo(function ListRow({
  kind,
  id,
  title,
  thumbnail,
  meta,
  date,
  selected,
  narrow,
  archived,
  material,
  onOpen,
  onArchive,
  onRestore,
}: ListRowProps) {
  const [busy, setBusy] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)
  const archiveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => {
    if (archiveTimerRef.current) clearTimeout(archiveTimerRef.current)
  }, [])

  const canonicalHref = kind === "story" ? `/stories/${id}` : `/posts/${id}`
  const openInNewTab = () => window.open(canonicalHref, "_blank", "noopener,noreferrer")

  async function run(action: () => Promise<unknown> | unknown) {
    if (busy) return
    setBusy(true)
    try {
      await action()
    } finally {
      setBusy(false)
    }
  }

  function handleClick(e: React.MouseEvent<HTMLLIElement>) {
    if (isNewTabClick(e)) {
      e.preventDefault()
      openInNewTab()
      return
    }
    onOpen(kind, id, e.currentTarget)
  }

  function handleAuxClick(e: React.MouseEvent<HTMLLIElement>) {
    if (!isAuxNewTab(e)) return
    const link = (e.target as HTMLElement).closest?.("a[href]")
    if (link && e.currentTarget.contains(link)) return
    e.preventDefault()
    openInNewTab()
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLLIElement>) {
    if (e.target !== e.currentTarget) return
    if (e.key !== "Enter" && e.key !== " ") return
    e.preventDefault()
    onOpen(kind, id, e.currentTarget)
  }

  // A Dislike archives after the same beat as the card (MaterialCard).
  function handleFeedback(type: "LIKE" | "DISLIKE") {
    if (type !== "DISLIKE") return
    archiveTimerRef.current = setTimeout(() => void run(onArchive), 450)
  }

  const showThumb = !!thumbnail && !imageFailed
  const age = relativeAge(date)

  return (
    <li
      role="button"
      tabIndex={0}
      aria-current={selected ? "true" : undefined}
      data-list-row={listRowKey(kind, id)}
      data-peek-keep-open=""
      onClick={handleClick}
      onAuxClick={handleAuxClick}
      onKeyDown={handleKeyDown}
      className={cn(
        "group flex cursor-pointer items-start gap-3 px-3 py-2.5 transition-colors duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/55",
        selected ? "bg-primary-subtle" : "hover:bg-accent/60",
        archived && "opacity-60"
      )}
    >
      {/* Always a 56px slot, so titles line up with or without an image. */}
      {showThumb ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote feed images, same as CardCover
        <img
          src={thumbnail!}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className="h-14 w-14 shrink-0 rounded-md bg-muted object-cover"
        />
      ) : (
        <div
          aria-hidden="true"
          data-list-thumb-placeholder=""
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-muted text-lg font-semibold text-muted-foreground"
        >
          {(meta.trim()[0] ?? "?").toUpperCase()}
        </div>
      )}

      <div className="min-w-0 flex-1">
        <p className={cn("line-clamp-2 text-sm font-semibold leading-snug", selected && "text-primary-emphasis")}>
          {kind === "story" && <Layers className="mr-1 inline h-[14px] w-[14px] align-[-2px] text-muted-foreground" aria-label="Story" />}
          {title || "Untitled"}
        </p>
        {/* Meta on the left, actions on the right, one line: keeps rows dense. */}
        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="min-w-0 truncate">{meta}</span>
          {age && (
            <>
              <span aria-hidden="true">·</span>
              <span className="shrink-0" suppressHydrationWarning>{age}</span>
            </>
          )}
          {/* Stop propagation so a button press never also opens the row. */}
          <div
            data-list-row-actions=""
            className={cn(
              "-my-1.5 ml-auto shrink-0 items-center gap-0.5",
              narrow && !selected ? "hidden group-hover:flex group-focus-within:flex" : "flex"
            )}
            onClick={(e) => e.stopPropagation()}
          >
            {material && (
              <MaterialFeedbackButtons
                materialId={material.id}
                existingFeedback={material.feedbacks?.[0] ?? null}
                onFeedbackSubmitted={handleFeedback}
                compact
              />
            )}
            {material && (
              <Button variant="ghost" size="icon" asChild aria-label="Open original" title="Open original (o)">
                <a href={material.url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-[16px] w-[16px]" />
                </a>
              </Button>
            )}
            {archived ? (
              <Button
                variant="ghost"
                size="icon"
                disabled={busy}
                onClick={() => void run(onRestore)}
                aria-label={kind === "story" ? "Restore all" : "Restore"}
                title={kind === "story" ? "Restore all" : "Restore"}
              >
                <ArchiveRestore className="h-[16px] w-[16px]" />
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                disabled={busy}
                onClick={() => void run(onArchive)}
                aria-label={kind === "story" ? "Archive all" : "Archive"}
                title={kind === "story" ? "Archive all (e)" : "Archive (e)"}
              >
                <Archive className="h-[16px] w-[16px]" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </li>
  )
})
