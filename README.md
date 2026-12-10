# Tuesday.com

Visual Monday.com-style work & task scheduling web app, initialized from `aicyberwar/fusion-web-template`.

A single-page React workspace: tasks live in collapsible, colour-coded groups and
the same board is presented through three synchronized views.

## Features

- **Collapsible, colour-coded groups** (`This Week`, `Next Sprint`, `Backlog`) with
  inline rename, inline `+ Add task`, inline `+ New group`, a chevron toggle, and a
  task counter. Each group footer shows a live progress bar.
- **Three synchronized views** sharing one store:
  - **Table** — rich rows with an inline-editable title and a table-style header row.
  - **Kanban** — one column per status; cycling a card's pill moves it between columns.
  - **Schedule** — tasks bucketed by due date, ascending, with a trailing `No date`
    bucket and an `Overdue` accent for past dates.
- **Animated interactive atoms** on every surface (table rows, kanban cards, schedule
  rows): clickable Status pills cycling `Working on it → Done → Stuck → Scheduled`
  with a 250ms pulse and a 600ms celebration glow on Done, clickable Priority chips
  (`Low → Medium → High`), clickable Owner badges, and a native date picker.
- **Search plus status and group filters** applied identically in all three views,
  with per-group and board-level empty states.
- **`localStorage` persistence** under `tuesday-com:board:v1`, with a
  **Reset Demo Data** button that restores the seeded demo board.
- **Accessible by construction** — every atom is a real `<button>`/`<input>` with a
  descriptive name, every pill pair clears 4.5:1 contrast (locked by unit test), and
  all motion respects `prefers-reduced-motion`.

See [DESIGN.md](./DESIGN.md) for the full surface, palette, motion, and persistence spec.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Local Vite dev server |
| `pnpm lint` | Biome check over `src` |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm test` | Vitest + React Testing Library suite |
| `pnpm build` | Typecheck + production bundle (`dist/`) |
| `pnpm test:e2e` | Headless-Chromium smoke flow against `dist/` (run `pnpm build` first) |
| `pnpm qa` | Headless Chromium QA (`fusion-qa`): errors, overflow, axe, bundle budget |
| `pnpm qa:visual` | `fusion-qa` plus the OpenRouter screenshot review |
| `pnpm check` | **The gate**: lint → typecheck → test → build → e2e → `qa:visual` |

Remove the temporary `qa-artifacts/` directory (screenshots + QA report) before committing.
