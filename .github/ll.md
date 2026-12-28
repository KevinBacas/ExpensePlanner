# Expense Planner Guidelines

## Project Context

- Build this French-language budgeting app with Next.js 16 App Router, React 19, strict TypeScript, and Tailwind CSS v4.
- Treat the application as client-local: persisted entries live in `localStorage`; there is no backend, database, or authentication layer.
- Keep user-facing copy in French and code identifiers in English.

## Repository Organization

- `src/app/`: routes, layouts, metadata, and global styles.
- `src/components/`: reusable React UI components.
- `src/hooks/`: reusable stateful React orchestration.
- `src/lib/`: domain types, constants, pure calculations/formatters, and browser storage.
- `public/`: static assets.
- Keep dependencies directed toward `src/lib`: library code must not import from hooks, components, or routes.

## Engineering Conventions

- Use the `@/` alias for imports from `src/`.
- Keep TypeScript strict; model domain data explicitly and do not introduce `any`.
- Use PascalCase for components and their files, camelCase for functions and variables, and UPPER_SNAKE_CASE for constants.
- Keep domain rules out of JSX. Put shared state behavior in hooks and reusable calculations or persistence logic in `src/lib/`.
- Preserve the external-store approach for `localStorage` state so server rendering and hydration remain safe.
- Prefer named exports for reusable components, hooks, types, constants, and utilities.
- Make focused changes and reuse existing patterns before adding dependencies or abstractions.

## Commands and Validation

- Install dependencies with `npm install`.
- Run locally with `npm run dev`.
- Run linting with `npm run lint`.
- Validate production behavior and TypeScript with `npm run build`.
- Follow [CODING_STANDARDS.md](../CODING_STANDARDS.md) for code review and validation. Run `npm test` for Node tests and `npm run test:e2e` for Playwright after building.
- Check the project-local skill inventory with `npm run skills:check` after skill changes.
