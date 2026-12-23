# Budget persistence and Christmas domain implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development or superpowers:executing-plans. Implement independently owned slices with tests before code and validate against the two approved specifications.

**Goal:** Deliver coordinated, conflict-aware Budget persistence and a validated Christmas edition domain with historical anomaly recovery and confirmed person removal.

**Architecture:** Keep the two data models and backups independent. Deepen Budget store with browser storage and lock seams, and make its React adapter and dialogs consume explicit write results. Centralize Christmas edition operations and eligibility in a pure module while retaining the existing Christmas persistence and settlement calculation.

**Tech stack:** Next.js 16, React 19, TypeScript, Node test runner with tsx, native localStorage and Web Locks.

**Specs:** [Budget persistence](../specs/2026-12-23-budget-persistence-design.md) and [Christmas domain](../specs/2026-12-23-cadeaux-noel-modele-metier.md).

## Global constraints

- Retain `couple-expense-preview:entries:v2` raw JSON array and Budget backup v1. Preserve historical sub-cent values, enforce safe calculation range. Keep Budget projections unchanged.
- Retain `couple-expense-preview:christmas:v1` and Christmas backup v1 migration / v2 format. Preserve legacy self-funding lines as anomalies; no changes to Christmas cross-tab persistence protocol.
- Keep all application data browser-local. User confirmed full specs. Work only on `codex/budget-noel-domain`; publish a preview after verification.
- Do not silently drop recoverable data. Test observable state, data, write outcomes, compatibility and user journeys.

## Review focus

- A different tab deletes or changes the entry after open, while another entry changes independently. Merge only independent changes and recheck when resolving.
- Malformed local or imported data must not render as an empty valid budget or be erased without confirmation. Preserve raw content, legacy valid sub-cent values and safe range.
- Lock-unavailable browser remains read/export-only. Failed writes leave approved data intact and drafts retained.
- A historical Christmas self-pledge and complement must survive export and unrelated edits while blocking only that edition's settlement. Correction must remove the offending line explicitly.
- A person removal affects own fiche, other pledges/overrun shares, shared payments, delivery and changed totals. Preview and actual operation match, write atomically, and reject stale/failed saves.

## Task 1 — Budget persistence and React adapter

**Files:** `src/lib/store.ts`, `src/lib/budget-backup.ts`, new pure validation support if useful, `src/lib/budget-store.test.ts`, `src/hooks/useEntries.ts`.

**Interface contract:** Export `BudgetStoreSnapshot` with `status: 'loading'|'ready'|'invalid'|'unavailable'`, `entries: Entry[]`, `hasKnownBudget: boolean`, `canWrite: boolean`, `version: string|null|undefined` (opaque expected-content token), `raw?: string` for an invalid readable value. Export `BudgetWriteResult`: `{status:'saved'|'unchanged'}`, `{status:'conflict'; current:Entry|null}`, `{status:'changed'; snapshot:BudgetStoreSnapshot}`, `{status:'invalid'; reason:'storage'|'input'}`, or `{status:'unavailable'|'unsupported'|'failed'}`. `createBudgetStore({ getStorage, getLock, subscribeToStorage?, createId?, now? })` accepts a getter for a locally substitutable storage and `getLock(): BudgetLock | null` where `BudgetLock = <T>(operation: () => T) => Promise<T>`; browser adapter uses an exclusive Web Lock named with the storage key. Store exposes `getSnapshot`, `subscribe`, `refresh`, `addEntry(input)`, `updateEntry(original:Entry,input:EntryInput)`, `removeEntry(original:Entry)`, `restoreEntries(entries,expectedVersion:string|null)`, `resetBudget(expectedVersion:string|null)` returning promises for mutations; publish only after persistence. `useEntries()` returns `snapshot`, `entries`, existing monthly/annual/category summaries, `addEntry`, `updateEntry`, `removeEntry`, `restoreEntries`, `resetBudget`, `refresh`.

- [x] Write and run failing tests: valid loading vs corrupt/null entries, raw export, v1 validation/compat, sub-cent values and safe amounts, unsupported storage/locks, write/read failures, stale replace, merges of disjoint edits, same-entry conflict/deletion, retry and notification.
- [x] Implement the store and validator; connect `useEntries` to snapshot without changing projection arithmetic. Browser adapter listens to storage events for the Budget key or clear, and creates IDs through existing `createLocalId`.
- [x] Run `node --import tsx --test src/lib/budget-store.test.ts`. Review all commit paths for persisted data and lock protection.

## Task 2 — Budget interactions

**Files:** `src/components/BudgetDashboard.tsx`, `src/components/BudgetBackupActions.tsx`, `src/components/EntryList.tsx`, `src/components/EntryDialog.tsx`, `src/components/EntryForm.tsx` and small local UI helpers if needed.

**Consumes:** Task 1 contract. Keep existing labels and design where possible.

- [x] Implement ready/loading/invalid/unavailable/unsupported states and exact raw download/recovery, current backup export, restore/reset confirmation with captured version and reconfirmation after `changed`.
- [x] Handle async add/update/delete results, prevent duplicate submissions, preserve failed drafts, explicit comparison of current vs draft and choose version; recreate a deleted entry only on explicit action; abort dirty forms only after confirmation and warn on navigation where browser allows.
- [x] Preserve success messages and focus after confirmed success, disable only writes where required. No form values lost after failed writes and no optimistic budget values in summary.
- [x] Review the flow against every interaction in the Budget spec.

## Task 3 — Noël domain and interactions

**Files:** `src/lib/christmas/edition.ts` (+ tests), `backup.ts`, `store.ts`, `settlement.ts` (+ existing tests as needed), `src/components/ChristmasDashboard.tsx`, `ChristmasRecipientCard.tsx`, `ChristmasSettlement.tsx`, `src/components/christmas/ChristmasPeople.tsx`, `ChristmasRecipientEditor.tsx` and other Noël-only UI helpers if needed.

- [x] Write and run failing tests for pure operations, role eligibility and ID invariants, own-funding rejection / own advance valid, legacy self-funding preservation and progressive separate correction, dormant delivery normalization without rewriting raw, overrun and delivery status, confirmed-cascade planning and application (shared purchase, own fiche, payee assignment), stale/failed store no partial write, compatibility v1/v2.
- [x] Implement pure domain operations and common structural validation, historical anomaly detection, normalization, atomic removal preview/mutation. Keep store comparison-before-write and legacy decoder; ordinary save cannot introduce or modify positive self-funding. Extend settlement pending issues and keep existing valid arithmetic intact.
- [x] Connect UI through domain operations, show actionable anomaly rows and explicit removal impact with counts/money/affected fiches, require confirmation and handle failed/stale store writes; no direct reassignment or automatic loss of historical amounts. Preserve existing Noël backup UI and payment forms.
- [x] Run `node --import tsx --test src/lib/christmas/*.test.ts` and compare against approved Noël scenarios.

## Task 4 — integration, browser testing and preview

- [x] Update `npm test` to cover Budget and Noël unit tests; add automated browser checks with a repeatable harness for two tabs, failure, stale restore/raw recovery, and Noël anomaly/cascade as planned. Verify interfaces fit together, review both specs and fix regressions.
- [x] Run `npm test`, `npm run lint`, `npx tsc --noEmit`, and `npm run build`. Exercise actual browser paths with synthetic isolated storage. Record any limits.
Publication procedure: commit and push `codex/budget-noel-domain`; verify the resulting Vercel Preview, its source commit, READY state and both routes.

Local verification: 36 unit tests, 10 Chromium browser scenarios, ESLint, TypeScript and the production build passed. Browser scenarios use isolated synthetic data.
