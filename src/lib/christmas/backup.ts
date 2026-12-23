import { isChristmasEditionList } from "./validation";
import { normalizeEdition } from "./edition";
export { isChristmasEditionList } from "./validation";
import type { ChristmasEdition } from "./types";

const BACKUP_FORMAT = "expense-planner/christmas";
const BACKUP_VERSION = 2;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function serializeChristmasBackup(editions: ChristmasEdition[]): string {
  return JSON.stringify({ format: BACKUP_FORMAT, version: BACKUP_VERSION, editions }, null, 2);
}

function migrateSingleBuyerEditions(value: unknown): unknown {
  if (!Array.isArray(value)) return value;

  return value.map((edition: unknown) => {
    if (!isRecord(edition) || !Array.isArray(edition.recipients)) return edition;
    const recipients = edition.recipients.map((recipient: unknown) => {
      if (!isRecord(recipient) || !Array.isArray(recipient.purchases)) return recipient;
      const purchases = recipient.purchases.map((purchase: unknown) => {
        if (!isRecord(purchase)) return purchase;
        const { id, label, paidById, cents } = purchase;
        return { id, label, payments: [{ personId: paidById, cents }] };
      });
      return { ...recipient, purchases };
    });
    return { ...edition, recipients };
  });
}

export function parseChristmasBackup(text: string): ChristmasEdition[] {
  const value: unknown = JSON.parse(text);
  if (!isRecord(value) || value.format !== BACKUP_FORMAT ||
      (value.version !== 1 && value.version !== BACKUP_VERSION)) {
    throw new Error("Sauvegarde de Noël invalide.");
  }

  const editions = value.version === 1 ? migrateSingleBuyerEditions(value.editions) : value.editions;
  if (!isChristmasEditionList(editions)) throw new Error("Sauvegarde de Noël invalide.");
  return editions.map(normalizeEdition);
}
