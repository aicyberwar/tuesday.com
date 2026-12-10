# Repository Engineering & QA Rules

Every task executed in this repository must pass all quality gates before moving to **In review**:

1. **Plan & Design First:** Read `DESIGN.md` before building UI features and update it when adding new surfaces, routes, or states.
2. **Real Tests & E2E Flows:**
   - Write or update Vitest unit/component tests (`src/*.test.tsx`) for all new logic and UI state.
   - Update `e2e/smoke.spec.mjs` to exercise key interactive flows (creating items, cycling state/dates, reload survival) in real headless Chromium.
3. **Full Verification Gate (`pnpm check`):**
   - Run `pnpm check` (`pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm test:e2e && pnpm qa:visual`) before claiming completion:
     - Biome lint (`src/`) passes with zero unused imports/variables
     - Strict TypeScript (`tsc --noEmit`) + Vitest + Vite production build (`dist/`) pass
     - `e2e/smoke.spec.mjs` passes interactive Chromium flow assertions
     - `fusion-qa --visual` confirms `0` page/console/asset errors, `0` horizontal overflow on Desktop (`1440x900`) & Mobile (`390x844`), `0` WCAG 2.1 A/AA critical/serious `axe-core` accessibility violations, gzipped JS bundle `<= 350 KB`, and passes OpenRouter screenshot visual audit
   - Remove temporary `qa-artifacts/` before committing (the `.githooks/pre-commit` guard also blocks committing `.env*`, secret patterns, or `qa-artifacts/`).
4. **Design Standards:**
   - Use cohesive color tokens, accessible contrast (`>= 4.5:1`), smooth `transition` micro-interactions, keyboard navigation, and responsive mobile layouts.
