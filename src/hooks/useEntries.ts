"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  addEntryToStore,
  getServerSnapshot,
  getSnapshot,
  removeEntryFromStore,
  subscribe,
  updateEntryInStore,
} from "@/lib/store";
import { annualAmount, monthlyAverageAmount } from "@/lib/format";
import type {
  CategoryTotal,
  Entry,
  EntryInput,
  EntryType,
  Summary,
} from "@/lib/types";

export type NewEntry = EntryInput;

function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function buildSummary(
  entries: Entry[],
  amountOf: (entry: Entry) => number,
): Summary {
  let income = 0;
  let expense = 0;
  let saving = 0;
  for (const entry of entries) {
    const value = amountOf(entry);
    if (entry.type === "income") income += value;
    else if (entry.type === "expense") expense += value;
    else saving += value;
  }
  return { income, expense, saving, remaining: income - expense - saving };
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

  const monthlySummary = useMemo(
    () => buildSummary(entries, monthlyAverageAmount),
    [entries],
  );

  const annualSummary = useMemo(
    () => buildSummary(entries, annualAmount),
    [entries],
  );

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
    monthlySummary,
    annualSummary,
    annualCategoryTotals,
  };
}
