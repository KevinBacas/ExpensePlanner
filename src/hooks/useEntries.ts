"use client";

import { useMemo, useSyncExternalStore } from "react";
import { budgetStore, getBudgetServerSnapshot } from "@/lib/store";
import { annualAmount } from "@/lib/format";
import { buildBudgetSummaries } from "@/lib/summary";
import type {
  CategoryTotal,
  Entry,
  EntryInput,
  EntryType,
} from "@/lib/types";

export type NewEntry = EntryInput;

function buildCategoryTotals(
  entries: Entry[],
  type: EntryType,
  amountOf: (entry: Entry) => number,
): CategoryTotal[] {
  const map = new Map<string, number>();
  for (const entry of entries) {
    if (entry.type !== type) continue;
    map.set(entry.category, (map.get(entry.category) ?? 0) + amountOf(entry));
  }
  return Array.from(map.entries())
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);
}

export function useEntries() {
  const snapshot = useSyncExternalStore(
    budgetStore.subscribe,
    budgetStore.getSnapshot,
    getBudgetServerSnapshot,
  );
  const { entries } = snapshot;

  const { monthlySummary, annualSummary } = useMemo(() => buildBudgetSummaries(entries), [entries]);

  const annualCategoryTotals = useMemo(
    () => ({
      income: buildCategoryTotals(entries, "income", annualAmount),
      expense: buildCategoryTotals(entries, "expense", annualAmount),
      saving: buildCategoryTotals(entries, "saving", annualAmount),
    }),
    [entries],
  );

  return {
    snapshot,
    entries,
    addEntry: budgetStore.addEntryWithId,
    removeEntry: budgetStore.removeEntry,
    updateEntry: budgetStore.updateEntry,
    restoreEntries: budgetStore.restoreEntries,
    resetBudget: budgetStore.resetBudget,
    refresh: budgetStore.refresh,
    monthlySummary,
    annualSummary,
    annualCategoryTotals,
  };
}
