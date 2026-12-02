import { FREQUENCY_ANNUAL_FACTOR } from "./constants";
import type { Entry, Summary } from "./types";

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

export function buildBudgetSummaries(entries: Entry[]): {
  monthlySummary: Summary;
  annualSummary: Summary;
} {
  const annualCents = { income: 0, expense: 0, saving: 0 };

  for (const entry of entries) {
    const amount = Math.round(entry.amount * 100) * FREQUENCY_ANNUAL_FACTOR[entry.frequency];
    annualCents[entry.type] += amount;
  }

  const totals = {
    ...annualCents,
    remaining: annualCents.income - annualCents.expense - annualCents.saving,
  };

  return {
    monthlySummary: summarizePeriod(totals, 12),
    annualSummary: summarizePeriod(totals, 1),
  };
}
