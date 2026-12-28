import { annualAmountCents } from "./budget-entry";
import type { CategoryTotal, Entry, EntryType, Summary } from "./types";

function summarizePeriod(annualCents: Summary, months: number): Summary {
  const centsPerEuro = 100;
  const divisor = centsPerEuro * months;
  // Arrondit le solde au centime affiché, avec les demi-centimes à l'écart de zéro.
  const absoluteRemaining = Math.round(Math.abs(annualCents.remaining) / months) / centsPerEuro;

  return {
    income: annualCents.income / divisor,
    expense: annualCents.expense / divisor,
    saving: annualCents.saving / divisor,
    remaining: annualCents.remaining < 0 && absoluteRemaining !== 0 ? -absoluteRemaining : absoluteRemaining,
  };
}

export interface BudgetProjection {
  entries: Entry[];
  monthlySummary: Summary;
  annualSummary: Summary;
  annualCategoryTotals: Record<EntryType, CategoryTotal[]>;
}

function sortedCategories(totalsCents: Map<string, number>): CategoryTotal[] {
  return Array.from(totalsCents, ([category, cents]) => ({ category, amount: cents / 100 }))
    .sort((a, b) => b.amount - a.amount);
}

export function buildBudgetProjection(entries: Entry[]): BudgetProjection {
  const annualCents = { income: 0, expense: 0, saving: 0 };
  const categories: Record<EntryType, Map<string, number>> = {
    income: new Map(), expense: new Map(), saving: new Map(),
  };

  for (const entry of entries) {
    const cents = annualAmountCents(entry);
    annualCents[entry.type] += cents;
    const byCategory = categories[entry.type];
    byCategory.set(entry.category, (byCategory.get(entry.category) ?? 0) + cents);
  }

  const totals = {
    ...annualCents,
    remaining: annualCents.income - annualCents.expense - annualCents.saving,
  };

  return {
    entries,
    monthlySummary: summarizePeriod(totals, 12),
    annualSummary: summarizePeriod(totals, 1),
    annualCategoryTotals: {
      income: sortedCategories(categories.income),
      expense: sortedCategories(categories.expense),
      saving: sortedCategories(categories.saving),
    },
  };
}
