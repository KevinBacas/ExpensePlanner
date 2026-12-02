import { FREQUENCY_LABELS, TYPE_LABELS } from "./constants";
import type { Entry } from "./types";

const BACKUP_VERSION = 1;

function isRecord(value: unknown): value is Record<string, unknown> {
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
    typeof amount === "number" && Number.isFinite(amount * 100) && amount >= 0.01 &&
    typeof frequency === "string" && Object.hasOwn(FREQUENCY_LABELS, frequency) &&
    typeof createdAt === "number" && Number.isSafeInteger(createdAt) && createdAt >= 0
  );
}

export function serializeBudgetBackup(entries: Entry[]): string {
  return JSON.stringify({ version: BACKUP_VERSION, entries }, null, 2);
}

export function parseBudgetBackup(text: string): Entry[] {
  const backup: unknown = JSON.parse(text);
  if (!isRecord(backup) || backup.version !== BACKUP_VERSION || !Array.isArray(backup.entries)) {
    throw new Error("Format de sauvegarde inconnu.");
  }

  const entries: Entry[] = [];
  const ids = new Set<string>();
  for (const entry of backup.entries) {
    if (!isEntry(entry) || ids.has(entry.id)) {
      throw new Error("La sauvegarde contient une entrée invalide ou en double.");
    }
    ids.add(entry.id);
    entries.push(entry);
  }
  return entries;
}
