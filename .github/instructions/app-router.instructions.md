---
description: "Use when creating or editing Next.js App Router pages, layouts, route boundaries, metadata, or route-level composition."
name: "App Router"
applyTo: "src/app/**/*.{ts,tsx}"
---

# App Router Guidelines

- Use the App Router under `src/app`; do not introduce a `pages/` router.
- Keep pages and layouts as Server Components by default. Add `"use client"` only at the smallest boundary that needs hooks, event handlers, `localStorage`, or another browser API.
- Keep route files focused on layout and feature composition. Move reusable UI to `src/components`, stateful behavior to `src/hooks`, and domain logic to `src/lib`.
- Define static route metadata in the nearest layout or page that owns it.
- Import global CSS only from the root layout.
- Do not read browser storage during server rendering. Use the existing hook/store readiness state to avoid hydration mismatches.
- Keep page titles, metadata intended for users, and visible copy in French.
