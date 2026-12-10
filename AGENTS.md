# Repository Engineering & QA Rules

Every task executed in this repository must follow these quality gates before moving to **In review**:

1. **Plan & Design First:** Read `DESIGN.md` before building UI features and update it when adding new surfaces, routes, or states.
2. **Real Automated Tests:**
   - Write or update Vitest unit/component tests for all new logic and interactive flows.
   - Keep TypeScript strict (`pnpm typecheck` must pass cleanly).
3. **Production Build & Headless Browser QA:**
   - Run `pnpm typecheck && pnpm test && pnpm build`.
   - Run `fusion-qa --visual` (from `dist/`) and verify:
     - `0` uncaught `pageerror` or `console.error` events
     - `0` broken local asset requests (`404`/`500`)
     - `0` horizontal overflow at both Desktop (`1440x900`) and Mobile (`390x844`)
     - Clean visual audit pass before claiming completion (remove temporary `qa-artifacts/` before committing).
4. **Design Standards:**
   - Use cohesive color tokens, accessible contrast (`>= 4.5:1`), smooth `transition` micro-interactions, keyboard navigation, and responsive mobile layouts.
