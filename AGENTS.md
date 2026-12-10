# Repository Engineering & QA Rules

Read `DESIGN.md` before changing UI or routes, and update it when adding new surfaces or user flows.

## Build & Test Rules

1. Write or update Vitest unit/component tests (`src/*.test.tsx`) for every new logic module and interactive state.
2. Expand `e2e/smoke.spec.mjs` to exercise key interactive flows (creating/editing items, cycling states/dates, reload survival) in headless Chromium.
3. Preserve accessible contrast (`>= 4.5:1`), keyboard usability, smooth `150ms–250ms` transitions, and responsive layouts across `1440px` desktop and `390px` mobile.
4. Before moving any task to **In review**, run `pnpm check` and ensure every gate passes cleanly, then remove temporary `qa-artifacts/` before committing.

## Required Handoff Evidence

Every Executor and Reviewer handoff must cite measured results for:
- `pnpm check` exit `0` (Biome lint, `tsc --noEmit`, Vitest, Vite build, `e2e/smoke.spec.mjs`)
- `fusion-qa` `0` errors/overflow, `0` WCAG 2.1 A/AA critical/serious violations, JS gzip bundle `<= 350 KB`
- OpenRouter screenshot visual audit (`pass: true`)
