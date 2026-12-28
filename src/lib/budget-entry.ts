import { FREQUENCY_ANNUAL_FACTOR } from "./constants";
import type { Entry, EntryInput } from "./types";

// Lire le chiffre après les centimes évite les erreurs de 1,005 × 100.
// La notation décimale exponentielle (1e3) décale simplement la virgule.
function decimalCents(decimal: string): number {
  const [mantissa, exponent = "0"] = decimal.toLowerCase().split("e");
  const [whole, fraction = ""] = mantissa.split(".");
  const digits = whole + fraction;
  const end = whole.length + Number(exponent) + 2;
  if (end < 0) return 0;
  const cents = Number(digits.slice(0, end).padEnd(end, "0"));
  return digits[end] >= "5" ? cents + 1 : cents;
}

export function parseBudgetAmount(value: string): { amount: number; rounded: boolean } | null {
  const trimmed = value.trim();
  const decimalPattern = /^(?:(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?$/i;
  if (!decimalPattern.test(trimmed)) return null;
  const decimal = trimmed.replace(/[ \u00a0\u202f]/g, "").replace(",", ".");
  const amount = Number(decimal);
  if (!Number.isFinite(amount) || amount < 0.005) return null;
  const cents = decimalCents(decimal);
  const euros = cents / 100;
  // Le stockage historique en euros doit restituer exactement les mêmes centimes.
  if (cents < 1 || !Number.isSafeInteger(cents) || decimalCents(String(euros)) !== cents) return null;
  return { amount: euros, rounded: euros !== amount };
}

type Occurrence = Pick<Entry, "amount" | "frequency">;

export function annualAmountCents(entry: Occurrence): number {
  return decimalCents(String(entry.amount)) * FREQUENCY_ANNUAL_FACTOR[entry.frequency];
}

export function annualAmount(entry: Occurrence): number {
  return annualAmountCents(entry) / 100;
}

export function monthlyAverageAmount(entry: Occurrence): number {
  return annualAmountCents(entry) / 1200;
}

export function sameEntryInput(a: EntryInput, b: EntryInput): boolean {
  return a.type === b.type && a.category === b.category && a.label === b.label &&
    a.amount === b.amount && a.frequency === b.frequency;
}

export function sameEntry(a: Entry, b: Entry): boolean {
  return a.id === b.id && a.createdAt === b.createdAt && sameEntryInput(a, b);
}

export function entryFields(input: EntryInput): EntryInput {
  return {
    type: input.type, category: input.category, label: input.label,
    amount: input.amount, frequency: input.frequency,
  };
}
