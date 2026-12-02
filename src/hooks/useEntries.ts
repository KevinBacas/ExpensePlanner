"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  addEntryToStore,
  getServerSnapshot,
  getSnapshot,
  hasPersistenceFailed,
  removeEntryFromStore,
  restoreEntriesInStore,
  subscribe,
  updateEntryInStore,
} from "@/lib/store";
import { annualAmount } from "@/lib/format";
import { buildBudgetSummaries } from "@/lib/summary";
import type {
  CategoryTotal,
  Entry,
  EntryInput,
  EntryType,
} from "@/lib/types";

export type NewEntry = EntryInput;

function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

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
  const entries = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  // Passe à true après l'hydratation, une fois le store lu côté client.
  const loaded = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  const persistenceFailed = useSyncExternalStore(subscribe, hasPersistenceFailed, () => false);

  const addEntry = useCallback((data: NewEntry) => {
    addEntryToStore({
      id: createId(),
      createdAt: Date.now(),
      ...data,
    });
  }, []);

  const removeEntry = useCallback((id: string) => {
    removeEntryFromStore(id);
  }, []);

  const updateEntry = useCallback((id: string, data: EntryInput) => {
    updateEntryInStore(id, data);
  }, []);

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
    loaded,
    entries,
    addEntry,
    removeEntry,
    updateEntry,
    restoreEntries: restoreEntriesInStore,
    persistenceFailed,
    monthlySummary,
    annualSummary,
    annualCategoryTotals,
  };
}
