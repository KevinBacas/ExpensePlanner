---
description: "Use when adding tests, choosing test infrastructure, or editing unit, component, integration, and regression test files."
name: "Testing"
applyTo: ["**/*.test.{ts,tsx}", "**/*.spec.{ts,tsx}", "src/**/__tests__/**/*.{ts,tsx}"]
---

# Testing Guidelines

- Use the Node test runner with tsx for domain tests in `src/lib` and `src/lib/christmas`. Use Playwright for browser journeys in `tests/e2e`.
- Test observable behavior rather than component implementation details.
- Prefer unit tests for pure calculations and formatting in `src/lib`.
- For hooks and components, cover loading/hydration behavior, entry mutations, derived summaries, and user-visible French output.
- Isolate browser storage between tests and exercise malformed or absent persisted data when storage behavior changes.
- Query rendered UI by accessible role, name, or label whenever possible.
- Keep fixtures typed and small; use domain builders only when repetition justifies them.
- Run `npm test`, `npm run lint`, and `npm run build`. Run `npm run test:e2e` against the fresh production build for browser or persistence changes.
