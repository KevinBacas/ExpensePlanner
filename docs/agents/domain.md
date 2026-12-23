# Domain docs

Expense Planner uses a single domain documentation context covering the recurring budget and Christmas gift planning.

## Before exploring the codebase

- Read `GLOSSARY.md` at the repository root, when present.
- Read the architecture decision records in `docs/adr/` relevant to the area being changed.

The `domain-modeling` skill creates these files as terms and decisions are resolved, including through `grill-with-docs` and `improve-codebase-architecture`.

## File structure

```text
GLOSSARY.md
docs/adr/
src/
```

## Use the glossary's vocabulary

Use the defined domain terms consistently in discussions, specifications, issue titles, tests, and refactor proposals. If a necessary term is missing or ambiguous, resolve it through `domain-modeling`.

## Architecture decision records

Respect existing decisions in `docs/adr/`. Surface any proposal that conflicts with a recorded decision and explain why it is worth revisiting.

## Christmas funding and removal rules

The Christmas funding rule in `GLOSSARY.md` limits planned contributions and overrun shares to gifts for other recipients. Historical self-funding rows are preserved as anomalies that suspend the settlement until explicitly removed. A recipient may advance an actual purchase for their own gift and be reimbursed.

The compatibility behavior and the confirmed cascade for person removal are documented in `docs/superpowers/specs/2026-12-23-cadeaux-noel-modele-metier.md`, ADR 0005 and ADR 0006. The domain operations in `src/lib/christmas/edition.ts` enforce these rules.

[ADR 0007](../adr/0007-persistance-et-recuperation-noel.md) covers Christmas data freshness, recovery and draft protection. Keep budget entry merging specific to ADR 0004. A stale Christmas edit requires an explicit decision.
