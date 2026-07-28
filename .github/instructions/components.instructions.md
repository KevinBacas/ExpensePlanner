---
description: "Use when creating or editing React UI components, component props, interactions, accessibility, or reusable presentation."
name: "React Components"
applyTo: "src/components/**/*.tsx"
---

# Component Guidelines

- Use one primary PascalCase component per file and a named export.
- Name the props interface `<ComponentName>Props`, keep it near the component, and destructure props in the function signature.
- Add `"use client"` only when the component uses client-only React APIs, event handlers, or browser APIs.
- Keep components focused on presentation and interaction. Receive domain data and actions through typed props; move reusable state behavior to hooks and calculations to `src/lib`.
- Use type-safe `Record<Union, Value>` mappings for labels, colors, or variants that must cover every domain case.
- Keep visible text and accessibility labels in French.
- Use semantic HTML, associate labels with controls, set button types explicitly, and preserve keyboard-visible focus states.
- Extract a subcomponent when it represents a reusable concept or materially simplifies the parent; avoid wrappers that only add indirection.
