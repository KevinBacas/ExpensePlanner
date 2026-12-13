import { MAX_EDITION_CENTS } from "./money";
import type { ChristmasEdition } from "./types";

const BACKUP_FORMAT = "expense-planner/christmas";
const BACKUP_VERSION = 2;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function isChristmasEditionList(value: unknown): value is ChristmasEdition[] {
  if (!Array.isArray(value)) return false;
  const years = new Set<number>();

  for (const edition of value) {
    if (!isRecord(edition)) return false;
    const { year, people, recipients } = edition;
    if (typeof year !== "number" || !Number.isInteger(year) || year < 1000 || year > 9999 ||
        years.has(year) || !Array.isArray(people) || !Array.isArray(recipients)) return false;
    years.add(year);

    const personIds = new Set<string>();
    for (const person of people) {
      if (!isRecord(person) || !isText(person.id) || !isText(person.name) || personIds.has(person.id)) return false;
      personIds.add(person.id);
    }

    const isKnownPerson = (id: unknown): id is string => typeof id === "string" && personIds.has(id);
    let editionTotal = 0;
    function acceptsAmount(cents: unknown): boolean {
      if (typeof cents !== "number" || !Number.isSafeInteger(cents) || cents <= 0 ||
          cents > MAX_EDITION_CENTS - editionTotal) return false;
      editionTotal += cents;
      return true;
    }

    function validParticipations(rows: unknown): boolean {
      if (!Array.isArray(rows)) return false;
      const participants = new Set<string>();
      for (const row of rows) {
        if (!isRecord(row) || !isKnownPerson(row.personId) || participants.has(row.personId) ||
            !acceptsAmount(row.cents)) return false;
        participants.add(row.personId);
      }
      return true;
    }

    const recipientIds = new Set<string>();
    for (const recipient of recipients) {
      if (!isRecord(recipient)) return false;
      const { personId, pledges, overrunShares, purchases, delivery } = recipient;
      if (!isKnownPerson(personId) || recipientIds.has(personId) ||
          !validParticipations(pledges) || !validParticipations(overrunShares) ||
          !Array.isArray(purchases)) return false;
      recipientIds.add(personId);

      const purchaseIds = new Set<string>();
      for (const purchase of purchases) {
        if (!isRecord(purchase) || !isText(purchase.id) || purchaseIds.has(purchase.id) ||
            !isText(purchase.label) || !Array.isArray(purchase.payments) ||
            purchase.payments.length === 0 || !validParticipations(purchase.payments)) return false;
        purchaseIds.add(purchase.id);
      }

      if (delivery !== null && (!isRecord(delivery) ||
          (delivery.method !== "envelope" && delivery.method !== "transfer") ||
          !isKnownPerson(delivery.paidById) || delivery.paidById === personId)) return false;
    }
  }

  return true;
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
  return editions;
}
