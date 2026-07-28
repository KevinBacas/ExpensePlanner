import { FREQUENCY_ANNUAL_FACTOR } from "./constants";
import type { Entry } from "./types";

const currencyFormatter = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
});

export function formatCurrency(value: number): string {
  return currencyFormatter.format(value);
}

/** Montant total d'une entrée sur une année complète. */
export function annualAmount(entry: Entry): number {
  return entry.amount * FREQUENCY_ANNUAL_FACTOR[entry.frequency];
}

/** Montant moyen d'une entrée ramené à un mois (annuel / 12). */
export function monthlyAverageAmount(entry: Entry): number {
  return annualAmount(entry) / 12;
}
