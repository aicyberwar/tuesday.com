# Tuesday.com — Visual Work & Task Scheduler Design Spec

## Product Direction
A vibrant, joyful Monday.com-inspired work OS and task scheduler built for fast visual tracking.

## Visual & Motion System
- **Color Palette:** Clean light/dark workspace canvas with saturated Monday-style semantic status pills:
  - Done: Emerald (`#00c875`)
  - Working on it: Amber (`#fdab3d`)
  - Stuck: Coral Red (`#e2445c`)
  - Scheduled / Ready: Indigo (`#579bfc`)
  - Priority badges in Violet / Sky / Rose accents
- **Motion:** Tactile micro-animations (`150ms–250ms` cubic-bezier) on group collapse/expand, status pill cycling, task row entrance/removal, view switching (Board Table, Kanban, Schedule Timeline), and celebration pulse when marking tasks Done.

## Verification Checklist
- [x] Create, edit, schedule (due date), filter, search, and delete tasks across multiple collapsible groups
- [x] Interactive Status & Priority pills cycle cleanly with smooth transitions
- [x] Board Table + Kanban + Schedule/Timeline views all work cleanly
- [x] `localStorage` persistence survives page reload
- [x] `pnpm check` (Biome, tsc, Vitest, Vite build, headless e2e, `fusion-qa --visual`) passes on Desktop (`1440x900`) and Mobile (`390x844`)

---

# Shipped Surfaces & Flows

## 1. Workspace canvas
Resolution: a **dark workspace canvas**. The four mandated status hexes are highly
saturated, and a deep navy surface maximises their pop while keeping every text
pair far above the 4.5:1 rule. The canvas is painted by `.app-canvas`:

```
radial-gradient(1100px 520px at 12% -8%, rgba(87,155,252,.24), transparent 60%),
radial-gradient(900px 480px at 88% 2%,   rgba(162,93,220,.22), transparent 62%),
linear-gradient(180deg, #040a1c 0%, #020617 46%, #020617 100%)
```

`index.html` keeps `<body class="bg-slate-950 text-slate-100 antialiased">`; the
document title stays `Tuesday.com — Visual Work & Task Scheduler`. `:root` declares
`color-scheme: dark` so native controls (the date input, `<select>` popups,
scrollbars) render legibly on that canvas.

Design tokens live at the top of `src/index.css`:

| Token | Value | Use |
| --- | --- | --- |
| `--tc-bg` | `#020617` | Page background |
| `--tc-surface` / `--tc-surface-strong` | `rgba(255,255,255,.045)` / `.08` | Panels, cards, hovering rows |
| `--tc-border` / `--tc-border-strong` | `rgba(255,255,255,.12)` / `.22` | Card outlines, control outlines |
| `--tc-text` | `#e2e8f0` | Primary ink |
| `--tc-text-muted` | `#94a3b8` | Secondary ink (7.3:1 on `#0b1224`) |
| `--tc-focus` | `#7dd3fc` | `:focus-visible` ring |
| `--tc-ease` | `cubic-bezier(.22,1,.36,1)` | Shared easing for every transition |

## 2. Status system (locked hexes)

`src/lib/status.ts` owns the cycle and the palette. The four hexes are the
contract from the original spec and are asserted verbatim in `status.test.ts`;
only the ink may be tuned for contrast.

| Key | Label | Pill background | Ink | Ratio |
| --- | --- | --- | --- | --- |
| `working` | Working on it | `#fdab3d` | `#141414` | 9.71:1 |
| `done` | Done | `#00c875` | `#141414` | 8.35:1 |
| `stuck` | Stuck | `#e2445c` | `#141414` | 4.58:1 |
| `scheduled` | Scheduled | `#579bfc` | `#141414` | 6.58:1 |

Click order wraps `working → done → stuck → scheduled → working`. New tasks
default to `working`, so a single click lands on Done and fires the celebration
glow. `DONE_HEX` is reused for the progress fill.

## 3. Priority system

`src/lib/priority.ts` owns a wrapping `low → medium → high → low` cycle and a
tinted-chip palette (light accent background, deep accent ink, 1px accent border).

| Key | Label | Accent | Chip | Ink | Border | Ratio |
| --- | --- | --- | --- | --- | --- | --- |
| `low` | Low | Violet | `#efe9ff` | `#5b34c9` | `#c7b4f5` | 6.39:1 |
| `medium` | Medium | Sky | `#e3f1ff` | `#0b6bb8` | `#a8cdf0` | 4.80:1 |
| `high` | High | Rose | `#ffe8ec` | `#c22648` | `#f2aabb` | 4.91:1 |

Both palettes are locked by `contrast.test.ts` / `status.test.ts` /
`priority.test.ts`, which call the WCAG helpers in `src/lib/contrast.ts`. A
palette change that drops below 4.5:1 fails CI.

## 4. Views and flows

One `useBoard()` store feeds three synchronized views; switching views never
loses data because the view mode is the only ephemeral part of the switch.

### Board Table (default, `data-testid="board-table"`)
- One `GroupSection` per filtered group plus a table-style header row
  (Task / Status / Priority / Owner / Due date / Actions).
- Group header: colour bar, collapse chevron (`aria-expanded` + `aria-controls`),
  inline-rename heading, and a "N tasks" / "N of M tasks" counter.
- Group body: one `TaskRow` per visible task, then an inline `+ Add task` control.
- Group footer: the progress bar (see §6) — always visible, even when collapsed.
- `+ New group` appends a group whose accent cycles through `GROUP_COLORS`.

### Kanban (`data-testid="kanban-view"`)
- Four columns in status cycle order, each `data-status`-tagged, with a count chip
  and a per-column empty state.
- Cards are pooled across all groups and carry a group-name chip plus the full
  atom set, so cycling a card's status pill moves it to the next column live.
- The columns row lives in a horizontal scroll container (`.kanban-track` is
  `width: max-content`), which is the expected pattern for a kanban board at any
  viewport.

### Schedule (`data-testid="schedule-view"`)
- Tasks are re-bucketed by due date: ascending ISO dates first, then a single
  trailing `No date` bucket (`data-date="none"`).
- Buckets strictly before `todayIso()` get an "Overdue" badge and an accent
  border; a bucket dated *today* never counts as overdue.
- Every row (`data-testid="schedule-item"`) shows a formatted date pill, the
  task, its group chip, and the shared atoms.

### Filters (shared by all three views)
`src/lib/filters.ts#applyFilters` handles search (case-insensitive on title or
owner), status, and group. Groups that survive the group filter are always
returned — even when every task is filtered out — so the group structure never
disappears and each group renders its own empty state. A board-wide
`data-testid="empty-state"` banner appears when zero tasks are visible.

## 5. Interactive atoms

Shared by the table, kanban, and schedule surfaces — no view hand-rolls its own
pill markup:

| Atom | `data-testid` | Contract |
| --- | --- | --- |
| `StatusPill` | `status-pill` | `data-status`, `data-pulse` during the 250ms click feedback, `data-celebrating` during the 600ms Done glow; inline `background-color`/`color` from `STATUS_META`; `aria-label="Status: <label>. Activate to change."` |
| `PriorityPill` | `priority-pill` | `data-priority`, inline chip/ink/border from `PRIORITY_META`, `aria-label="Priority: <label>. Activate to change."` |
| `OwnerBadge` | `owner-badge` | `data-owner`, hue-hashed initials avatar + name, `aria-label="Owner: <name>. Activate to change."`; click cycles the demo roster |
| `DateCell` | `date-input` | Native `<input type="date">` with a real label, `″No date″` chip (`data-testid="date-empty"`) while empty, clearing maps to `null` |

`TaskRow` adds an inline title editor (`task-title` → `task-title-input`, Enter
saves, Escape cancels) and a delete button whose label names the task.

**Accessibility note — the avatar initials are painted from CSS**
(`.owner-badge__avatar::after { content: attr(data-initials) }`) rather than being
text nodes. They are decorative, and leaving them in the text layer made the
control's visible text (`YOYou`) diverge from its accessible name, which
axe-core reports as `label-content-name-mismatch` (serious). `OwnerBadge.test.tsx`
guards the invariant that the visible text is contained in the accessible name.

## 6. Progress reporting
`groupProgress(group)` computes done-over-total across **all** of a group's tasks
and reports `{ done, total, percent }`. The footer renders
`role="progressbar"` with `aria-valuenow`/`min`/`max`, `aria-valuetext`, and a
`done/total · percent%` label. The bar is derived from the *raw* group, so it
keeps reporting the whole group while filters hide rows.

## 7. Persistence
- Key: `tuesday-com:board:v1` (`STORAGE_KEY`), payload `{ version: 1, groups }`.
- `loadBoard()` validates shape (version, group/task fields, valid status and
  priority keys, ISO-or-null due dates) and silently falls back to
  `createDemoData()` for a missing, corrupt, or version-mismatched payload.
- `saveBoard()` runs after every board mutation and swallows quota/SSR errors.
- **Reset Demo Data** dispatches `reset-demo`, which replaces board state with a
  fresh `createDemoData()`; the active view, search, and filters are intentionally
  preserved so the user keeps their slice.
- Demo data is deterministic for a fixed clock: three groups (`g-this-week`,
  `g-next-sprint`, `g-backlog`) and 11 tasks that together span all four statuses,
  all three priorities, all four owners, ≥1 overdue date, ≥1 future date, and
  three undated tasks.

## 8. Motion
All keyframes and transitions are declared in `src/index.css`.

| Animation | Duration | Target |
| --- | --- | --- |
| `task-row-in` | 200ms | `.task-row--entering` on mount |
| `task-row-out` | 200ms | `.task-row--removing` before the hard delete |
| `status-pulse` | 250ms | `.status-pill--pulse` on click |
| `celebrate-glow` | 600ms | `.status-pill--celebrating` when a task becomes Done |
| `view-in` | 200ms | `.view-panel` on view switch |
| chevron rotate / progress fill width | 200ms | group collapse, progress updates |

Everything else sits in the mandated 150–250ms band; the celebration glow is the
single deliberate exception at 600ms. `@media (prefers-reduced-motion: reduce)`
collapses every animation and transition to 0.001ms.

## 9. Responsive behaviour
- **≥640px:** the table and schedule render as wide grids with a sticky-feeling
  header row; the wide tracks stay inside `.scroll-x` containers so the document
  never scrolls sideways on tablets.
- **<640px:** the desktop column templates are replaced by a two-column grid and
  named grid areas, so each task becomes a stacked card — title + delete on the
  first row, status + priority, then owner + due date. No column is hidden off
  the right edge. Kanban keeps its horizontal column scroller, which is the
  conventional pattern for a board.
- Verified at `1440x900` and `390x844` by `fusion-qa`: `horizontalOverflowPx = 0`
  at both viewports.

## 10. Implementation notes
- Component CSS is **unlayered** and therefore outranks Tailwind's layered
  utilities of equal specificity. Modifiers that would normally be utilities are
  declared explicitly instead (for example `.field--search` owns the search
  field's left padding so the inline glyph can never cover the placeholder).
- Every custom class that participates in a layout contract carries a
  `data-testid` counterpart asserted by a Vitest suite; the responsive cell hooks
  (`task-cell--*`, `schedule-cell--*`) are asserted in `TaskRow.test.tsx` and
  `ScheduleView.test.tsx` because jsdom does not evaluate media queries.
