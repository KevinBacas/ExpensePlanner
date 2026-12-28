---
description: "Use when changing Tailwind classes, responsive layout, dark mode, global CSS, or visual and interaction states."
name: "Styling and Tailwind"
applyTo: ["src/app/**/*.tsx", "src/components/**/*.tsx", "src/**/*.css"]
---

# Styling Guidelines

- Use Tailwind CSS v4 utilities for component styling; reserve global CSS for Tailwind setup, theme tokens, and genuinely global rules.
- Follow [Pin et ivoire](../../DESIGN.md) and reuse semantic `budget-*` utilities from `src/app/globals.css`.
- Define new color roles in both theme palettes and check contrast, hover and focus states in each.
- Keep class names statically discoverable by Tailwind; use complete class strings in typed lookup maps instead of constructing utility names dynamically.
- Reuse a local class constant or shared component when a substantial utility sequence repeats.
- Preserve responsive behavior, readable contrast, visible focus states, and practical touch targets.
- Do not add CSS Modules, CSS-in-JS, or another styling dependency without a repository-wide need.
