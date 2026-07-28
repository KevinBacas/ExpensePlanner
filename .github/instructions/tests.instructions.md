---
description: "Use when adding tests, choosing test infrastructure, or editing unit, component, integration, and regression test files."
name: "Testing"
applyTo: ["**/*.test.{ts,tsx}", "**/*.spec.{ts,tsx}", "src/**/__tests__/**/*.{ts,tsx}"]
---

# Testing Guidelines

- The repository has no test runner yet. When introducing tests, choose a minimal setup compatible with Next.js, React, and TypeScript, then add an npm test script and its required configuration.
- Test observable behavior rather than component implementation details.
- Prefer unit tests for pure calculations and formatting in `src/lib`.
- For hooks and components, cover loading/hydration behavior, entry mutations, derived summaries, and user-visible French output.
- Isolate browser storage between tests and exercise malformed or absent persisted data when storage behavior changes.
- Query rendered UI by accessible role, name, or label whenever possible.
- Keep fixtures typed and small; use domain builders only when repetition justifies them.
- Run the configured test command, `npm run lint`, and `npm run build` after test-related changes.
