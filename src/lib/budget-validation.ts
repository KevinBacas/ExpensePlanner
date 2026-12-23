import { FREQUENCY_ANNUAL_FACTOR, FREQUENCY_LABELS, TYPE_LABELS } from "./constants";
import type { Entry } from "./types";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isEntry(value: unknown): value is Entry {
  if (!isRecord(value)) return false;
  const { id, type, category, label, amount, frequency, createdAt } = value;
  return (
    typeof id === "string" && id.trim() !== "" &&
    typeof type === "string" && Object.hasOwn(TYPE_LABELS, type) &&
    typeof category === "string" && category.trim() !== "" &&
    typeof label === "string" &&
    typeof amount === "number" && Number.isFinite(amount) && amount >= 0.01 &&
    typeof frequency === "string" && Object.hasOwn(FREQUENCY_LABELS, frequency) &&
    typeof createdAt === "number" && Number.isSafeInteger(createdAt) && createdAt >= 0
  );
}

/** Valide également les centimes annualisés utilisés par les projections. */
export function isBudgetEntryList(value: unknown): value is Entry[] {
  if (!Array.isArray(value)) return false;
  const ids = new Set<string>();
  let total = 0;
  for (const entry of value) {
    if (!isEntry(entry) || ids.has(entry.id)) return false;
    ids.add(entry.id);
    const cents = Math.round(entry.amount * 100);
    const annualCents = cents * FREQUENCY_ANNUAL_FACTOR[entry.frequency];
    if (!Number.isSafeInteger(cents) || !Number.isSafeInteger(annualCents) ||
        annualCents > Number.MAX_SAFE_INTEGER - total) return false;
    total += annualCents;
  }
  return true;
}
