---
description: "Use when changing Tailwind classes, responsive layout, dark mode, global CSS, or visual and interaction states."
name: "Styling and Tailwind"
applyTo: ["src/app/**/*.tsx", "src/components/**/*.tsx", "src/**/*.css"]
---

# Styling Guidelines

- Use Tailwind CSS v4 utilities for component styling; reserve global CSS for Tailwind setup, theme tokens, and genuinely global rules.
- Follow the existing `slate`, `emerald`, `rose`, and `sky` visual language unless the product design changes.
- Add matching `dark:` text, background, border, hover, and focus treatment when introducing a color-dependent UI state.
- Keep class names statically discoverable by Tailwind; use complete class strings in typed lookup maps instead of constructing utility names dynamically.
- Reuse a local class constant or shared component when a substantial utility sequence repeats.
- Preserve responsive behavior, readable contrast, visible focus states, and practical touch targets.
- Do not add CSS Modules, CSS-in-JS, or another styling dependency without a repository-wide need.
