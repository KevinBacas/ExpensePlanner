---
description: "Use when creating or editing custom React hooks, shared state orchestration, derived state, or localStorage-backed React state."
name: "React Hooks"
applyTo: "src/hooks/**/*.{ts,tsx}"
---

# Hook Guidelines

- Prefix custom hooks with `use` and follow the Rules of Hooks.
- Keep hooks free of JSX. Compose React state with typed functions from `src/lib`.
- Return a named object when exposing multiple values or actions so callers remain readable.
- Memoize derived collections or totals when the calculation is meaningful, and stabilize returned callbacks when their identity affects consumers.
- Keep `localStorage` access in the shared store rather than duplicating persistence inside hooks.
- Preserve an explicit readiness signal for browser-backed state so callers can render safely before hydration completes.
- Keep domain operations typed and intention-revealing, such as `addEntry` or `removeEntry`, rather than exposing raw state setters.
- Surface invalid state consistently; do not silently turn storage or domain failures into successful operations.
