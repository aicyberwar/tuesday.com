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
- [ ] Create, edit, schedule (due date), filter, search, and delete tasks across multiple collapsible groups
- [ ] Interactive Status & Priority pills cycle cleanly with smooth transitions
- [ ] Board Table + Schedule/Timeline (or Calendar) view both work cleanly
- [ ] `localStorage` persistence survives page reload
- [ ] `pnpm typecheck && pnpm test && pnpm build && fusion-qa --visual` passes on Desktop (`1440x900`) and Mobile (`390x844`)
