---
description: "Use when editing npm dependencies, scripts, TypeScript, Next.js, ESLint, PostCSS, or other repository configuration."
name: "Project Configuration"
applyTo:
  [
    "package.json",
    "package-lock.json",
    "tsconfig.json",
    "next.config.ts",
    "eslint.config.mjs",
    "postcss.config.mjs",
  ]
---

# Configuration Guidelines

- Use npm and keep `package.json` and `package-lock.json` synchronized through npm commands.
- Preserve strict TypeScript settings and the `@/*` to `src/*` path alias.
- Keep Next.js, ESLint, and PostCSS configuration minimal and in their existing module formats.
- Reuse existing scripts where possible. Give new scripts conventional, intention-revealing names and document them in the global instructions when they become part of normal validation.
- Add dependencies only for a demonstrated repository need, prefer packages compatible with the current Next.js and React versions, and avoid overlapping tools.
- After dependency or configuration changes, run the install command needed to apply them, then lint and build.
