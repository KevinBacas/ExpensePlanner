import { isBudgetEntryList, isRecord } from "./budget-validation";
import type { Entry } from "./types";

const BACKUP_VERSION = 1;

export function serializeBudgetBackup(entries: Entry[]): string {
  return JSON.stringify({ version: BACKUP_VERSION, entries }, null, 2);
}

export function parseBudgetBackup(text: string): Entry[] {
  const backup: unknown = JSON.parse(text);
  if (!isRecord(backup) || backup.version !== BACKUP_VERSION || !isBudgetEntryList(backup.entries)) {
    throw new Error("Sauvegarde du budget invalide ou incompatible.");
  }
  return backup.entries;
}
