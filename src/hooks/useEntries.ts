"use client";

import { useMemo, useSyncExternalStore } from "react";
import { budgetStore, getBudgetServerSnapshot } from "@/lib/store";
import { buildBudgetProjection } from "@/lib/summary";

export function useEntries() {
  const snapshot = useSyncExternalStore(
    budgetStore.subscribe,
    budgetStore.getSnapshot,
    getBudgetServerSnapshot,
  );
  const { entries } = snapshot;

  const projection = useMemo(() => buildBudgetProjection(entries), [entries]);

  return {
    snapshot,
    projection,
    addEntry: budgetStore.addEntry,
    removeEntry: budgetStore.removeEntry,
    updateEntry: budgetStore.updateEntry,
    restoreEntries: budgetStore.restoreEntries,
    resetBudget: budgetStore.resetBudget,
    refresh: budgetStore.refresh,
  };
}
