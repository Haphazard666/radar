# radar: Haphazard spec

Changes this fork makes on top of upstream Radaric. Each section is one feature. PM owns this file.

## 1. List view (three-pane reading)

Goal #4: "his own views and keyboard shortcuts". Upstream has one way to browse posts, a grid of large cards. This adds
a compact list that, with the existing side panel, reads like a classic three-pane RSS reader: sources on the left,
a dense list in the middle, the article on the right.

### Toggle

- A **Cards / List** button in the posts toolbar, next to the existing side-panel toggle. It shows the current
  layout (`LayoutGrid` icon for Cards, `List` icon for List) and carries `aria-pressed` like the side-panel toggle.
- The choice is a display preference: stored per browser in `localStorage` (`radar-layout-mode`), read after
  hydration, default `cards`. Same pattern as upstream's open mode.
- List mode always opens posts in the side panel. The side-panel toggle is hidden while List is on, because "open
  as full page" contradicts a list whose point is the reading pane. Switching back to Cards restores the user's
  own open-mode choice untouched.

### Row

One row per grid item, same order and same items as the grid (posts and story groups, same filter, same search).

| Part | Post | Story group |
| --- | --- | --- |
| Thumbnail | 64 x 64, first gallery image, cropped to fill; no image means no thumbnail column for that row | First image across the group's posts |
| Title | 2 lines max, ellipsis | The story title |
| Meta line | Source name, relative age ("2h", "3d") from `publishedAt`, falling back to `createdAt` | "N sources", relative age |
| Actions | Like, Dislike, Open original, Archive (Restore when archived) | Archive all (Restore all) |

- The row for the post or story open in the panel is highlighted and marked `aria-current="true"`.
- Plain click opens the side panel; Cmd/Ctrl/Shift/middle click open the full page in a new tab (upstream rule).
- Clicking a row while the panel is open switches the panel to that row. It does not close the panel first.
- A Dislike archives the post after the same 450 ms delay as the card.

### Layout

- On `lg` and wider, while the panel is open, the list leaves room for it on the right, so no row hides under the
  panel. Below `lg` the panel is upstream's bottom sheet and the list keeps the full width.
- The processing card (a parse or refilter run) sits above the list, full width.
- "Load more posts" and the empty state work as in the grid.

### Keyboard (List mode)

Upstream already has `j`/`k` while the panel is open. This adds, in List mode only:

| Key | Action |
| --- | --- |
| `j` / `k` with the panel closed | Open the first item |
| `o` | Open the open post's original URL in a new tab |
| `e` | Archive the open post or story; the panel moves on to the next item (upstream behaviour) |

All keys are ignored while typing in an input, while a text selection is live, and with Alt, Ctrl or Cmd held, the
same guard upstream uses for `j`/`k`. The selected row scrolls into view when `j`/`k` move past the visible area.

### Out of scope

- Unread or read state per row (upstream has no read tracking on the grid either).
- A save (bookmark) action on the row: saving stays in the panel, where upstream puts it.
- Resizable panes.

### Fork footprint

New files under `components/haphazard/` and `lib/haphazard/`. Edits to upstream files are limited to: rendering the
list in place of the grid in `materials-list.tsx`, one slot for the toggle in `posts-toolbar.tsx`, and one line in
`peek-panel.tsx` so a click on a row does not count as "outside" the panel.
