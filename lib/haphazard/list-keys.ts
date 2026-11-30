/**
 * Haphazard fork: keyboard intent for the List view (docs/haphazard/SPEC.md §1).
 *
 * Upstream's `navKeyIntent` (lib/peek/keyboard.ts) already owns `j`/`k` while
 * the side panel is open. This adds the List-only keys and uses the same guard:
 * nothing while typing, while a text selection is live, or with a modifier.
 */

export type ListKeyIntent = "open-first" | "open-original" | "archive" | null

function isEditableTarget(target: unknown): boolean {
  if (!target || typeof target !== "object") return false
  const el = target as { tagName?: unknown; isContentEditable?: unknown }
  const tag = typeof el.tagName === "string" ? el.tagName.toUpperCase() : ""
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true
  return el.isContentEditable === true
}

export function listKeyIntent(input: {
  key: string
  target: unknown
  selectionCollapsed: boolean
  /** Whether the side panel currently shows an item. */
  panelOpen: boolean
  altKey?: boolean
  ctrlKey?: boolean
  metaKey?: boolean
}): ListKeyIntent {
  const { key, target, selectionCollapsed, panelOpen, altKey, ctrlKey, metaKey } = input
  if (altKey || ctrlKey || metaKey) return null
  if (isEditableTarget(target)) return null
  if (!selectionCollapsed) return null
  const k = key.toLowerCase()
  if (!panelOpen) return k === "j" || k === "k" ? "open-first" : null
  if (k === "o") return "open-original"
  if (k === "e") return "archive"
  return null
}
