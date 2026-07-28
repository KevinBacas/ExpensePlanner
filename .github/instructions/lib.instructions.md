---
description: "Use when editing domain types, constants, formatting, calculations, or localStorage persistence in src/lib."
name: "Library and Domain Code"
applyTo: "src/lib/**/*.{ts,tsx}"
---

# Library Guidelines

- Keep `src/lib` independent of routes and UI components.
- Put shared domain object shapes in `types.ts`; prefer interfaces for object shapes and type aliases for unions or derived types.
- Name constants with UPPER_SNAKE_CASE. Use typed `Record` mappings when every union member requires a value.
- Keep formatting and calculation helpers pure, deterministic, and exposed as named exports.
- Reuse the established currency, frequency, and locale behavior instead of reproducing those rules in components.
- Centralize the storage key, serialization, mutations, subscriptions, and snapshots in `store.ts`.
- Guard browser-only APIs for server execution and provide a stable server snapshot for `useSyncExternalStore`.
- Update stored collections immutably and notify subscribers only after a successful state change.
- Validate parsed persisted data at the storage boundary when changing its shape; do not spread unchecked values through the application.
