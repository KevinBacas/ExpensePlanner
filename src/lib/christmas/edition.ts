import { getFundingAnomalies, rowsFor, type FundingKind } from "./funding";
import { isChristmasEditionList } from "./validation";
import { getRecipientTotals } from "./settlement";
import type { ChristmasEdition, ChristmasRecipient, GiftDelivery, GiftPurchase, Participation } from "./types";

export { getFundingAnomalies, type FundingKind } from "./funding";
export type Role = FundingKind | "buyer" | "delivery" | "recipient";
export type EditionResult = { ok: true; edition: ChristmasEdition } | { ok: false; reason: string };
const fail = (reason: string): EditionResult => ({ ok: false, reason });
export function getEligiblePeople(edition: ChristmasEdition, role: Role, recipientId?: string) {
  const recipient = edition.recipients.find(r => r.personId === recipientId);
  return edition.people.filter(({ id }) => {
    if (role === "recipient") return !edition.recipients.some(r => r.personId === id);
    if (role === "buyer") return !!recipient;
    if (id === recipientId) return false;
    if (role === "delivery") return !!recipient && getRecipientTotals(recipient).remainderCents > 0;
    if (role === "overrun" && (!recipient || getRecipientTotals(recipient).overrunCents === 0)) return false;
    return !!recipient && !rowsFor(recipient, role).some(row => row.personId === id);
  });
}

function normalizeDelivery(recipient: ChristmasRecipient): ChristmasRecipient {
  if (recipient.delivery && getRecipientTotals(recipient).remainderCents === 0) {
    return { ...recipient, delivery: null };
  }
  return recipient;
}

export function normalizeEdition(edition: ChristmasEdition): ChristmasEdition {
  return { ...edition, recipients: edition.recipients.map(normalizeDelivery) };
}

// Structural validation accepts historical rows. Ordinary writes may only retain or remove them.
export function isAllowedTransition(before: ChristmasEdition | undefined, after: ChristmasEdition): boolean {
  const old = before ? getFundingAnomalies(before) : [];
  return getFundingAnomalies(after).every(a => old.some(b =>
    a.recipientId === b.recipientId && a.kind === b.kind && a.cents === b.cents));
}

export function createChristmasEdition(editions: ChristmasEdition[], year: number): EditionResult {
  const edition = { year, people: [], recipients: [] };
  return isChristmasEditionList([...editions, edition]) ? { ok: true, edition } : fail("Cette année est invalide ou existe déjà.");
}

export type ChristmasCommand =
  | { type: "add-person"; personId: string; name: string }
  | { type: "rename-person"; personId: string; name: string }
  | { type: "add-recipient"; personId: string }
  | { type: "remove-recipient"; recipientId: string }
  | { type: "set-pledge" | "set-overrun"; recipientId: string; personId: string; cents: number }
  | { type: "remove-anomaly"; recipientId: string; kind: FundingKind }
  | { type: "set-purchase"; recipientId: string; purchase: GiftPurchase; existing?: boolean }
  | { type: "remove-purchase"; recipientId: string; purchaseId: string }
  | { type: "set-delivery"; recipientId: string; delivery: GiftDelivery | null };

export function applyChristmasCommand(edition: ChristmasEdition, command: ChristmasCommand): EditionResult {
  const next: ChristmasEdition = { ...edition };
  if (command.type === "add-person" || command.type === "rename-person") {
    const name = command.name.trim();
    if (!name || !command.personId.trim()) return fail("Renseigne un nom valide.");
    const exists = edition.people.some(p => p.id === command.personId);
    if (command.type === "add-person" ? exists : !exists) return fail("Personne indisponible.");
    next.people = command.type === "add-person"
      ? [...edition.people, { id: command.personId, name }]
      : edition.people.map(p => p.id === command.personId ? { ...p, name } : p);
  } else if (command.type === "add-recipient") {
    if (!getEligiblePeople(edition, "recipient").some(p => p.id === command.personId)) return fail("Destinataire indisponible.");
    next.recipients = [...edition.recipients, { personId: command.personId, pledges: [], purchases: [], overrunShares: [], delivery: null }];
  } else {
    const r = edition.recipients.find(r => r.personId === command.recipientId);
    if (!r) return fail("Fiche introuvable.");
    if (command.type === "remove-recipient") {
      next.recipients = edition.recipients.filter(item => item !== r);
    } else {
      let updated = { ...r };
      if (command.type === "set-pledge" || command.type === "set-overrun") {
        const kind = command.type === "set-pledge" ? "pledge" : "overrun";
        const rows = rowsFor(r, kind);
        const existing = rows.find(row => row.personId === command.personId);
        if (!edition.people.some(p => p.id === command.personId) || !Number.isSafeInteger(command.cents) || command.cents < 0)
          return fail("Personne ou montant invalide.");
        if (command.personId === r.personId && command.cents === 0 && existing)
          return fail("Retire explicitement cette ligne historique.");
        if (command.personId === r.personId && command.cents > 0)
          return fail("Un destinataire ne peut pas financer son propre cadeau.");
        if (kind === "overrun" && !existing && command.cents > 0 && getRecipientTotals(r).overrunCents === 0)
          return fail("Aucun dépassement à répartir.");
        const replacement: Participation[] = command.cents === 0 ? rows.filter(row => row.personId !== command.personId)
          : existing ? rows.map(row => row === existing ? { personId: command.personId, cents: command.cents } : row)
          : [...rows, { personId: command.personId, cents: command.cents }];
        updated = { ...r, [kind === "pledge" ? "pledges" : "overrunShares"]: replacement };
      } else if (command.type === "remove-anomaly") {
        if (!rowsFor(r, command.kind).some(row => row.personId === r.personId)) return fail("Anomalie introuvable.");
        updated = { ...r, [command.kind === "pledge" ? "pledges" : "overrunShares"]: rowsFor(r, command.kind).filter(row => row.personId !== r.personId) };
      } else if (command.type === "set-purchase") {
        const exists = r.purchases.some(p => p.id === command.purchase.id);
        if (exists !== !!command.existing) return fail("Achat indisponible.");
        updated = { ...r, purchases: exists ? r.purchases.map(p => p.id === command.purchase.id ? command.purchase : p) : [...r.purchases, command.purchase] };
      } else if (command.type === "remove-purchase") {
        if (!r.purchases.some(p => p.id === command.purchaseId)) return fail("Achat introuvable.");
        updated = { ...r, purchases: r.purchases.filter(p => p.id !== command.purchaseId) };
      } else if (command.type === "set-delivery") {
        if (command.delivery && !getEligiblePeople(edition, "delivery", r.personId).some(p => p.id === command.delivery?.paidById))
          return fail("Responsable de remise indisponible.");
        updated = { ...r, delivery: command.delivery };
      }
      next.recipients = edition.recipients.map(item => item === r ? updated : item);
    }
  }
  if (!isChristmasEditionList([next]) || !isAllowedTransition(edition, next)) {
    return fail("Les données ou montants sont invalides.");
  }
  return { ok: true, edition: normalizeEdition(next) };
}

export interface RemovalImpactRow {
  recipientId: string;
  removedPledgeCents: number;
  removedOverrunCents: number;
  removedPurchaseCents: number;
  purchases: { id: string; label: string; cents: number; removed: boolean }[];
  deliveryRemoved: boolean;
  before: ReturnType<typeof getRecipientTotals>;
  after: ReturnType<typeof getRecipientTotals>;
}
export interface RemovalPlan {
  ok: true;
  reference: string;
  personId: string;
  edition: ChristmasEdition;
  impact: { removedRecipientId: string | null; removedRecipient: ChristmasRecipient | null; affected: RemovalImpactRow[] };
}

export function planPersonRemoval(edition: ChristmasEdition, personId: string): RemovalPlan | { ok: false; reason: string } {
  if (!edition.people.some(p => p.id === personId)) return { ok: false, reason: "Personne introuvable." };
  const removedRecipient = edition.recipients.find(r => r.personId === personId) ?? null;
  const affected: RemovalImpactRow[] = [];
  const recipients = edition.recipients.filter(r => r.personId !== personId).map(r => {
    const removedPledgeCents = r.pledges.filter(p => p.personId === personId).reduce((s,p) => s+p.cents,0);
    const removedOverrunCents = r.overrunShares.filter(p => p.personId === personId).reduce((s,p) => s+p.cents,0);
    const purchases: RemovalImpactRow["purchases"] = [];
    const updatedPurchases = r.purchases.flatMap(p => {
      const payments = p.payments.filter(pay => pay.personId !== personId);
      const removed = p.payments.filter(pay => pay.personId === personId);
      if (removed.length) purchases.push({ id: p.id, label: p.label, cents: removed.reduce((s,pay) => s+pay.cents,0), removed: payments.length === 0 });
      return payments.length ? [{ ...p, payments }] : [];
    });
    const updated = normalizeDelivery({
      ...r,
      pledges: r.pledges.filter(p => p.personId !== personId),
      overrunShares: r.overrunShares.filter(p => p.personId !== personId),
      purchases: updatedPurchases,
      delivery: r.delivery?.paidById === personId ? null : r.delivery,
    });
    const deliveryRemoved = r.delivery !== null && updated.delivery === null;
    if (removedPledgeCents || removedOverrunCents || purchases.length || deliveryRemoved) {
      affected.push({ recipientId: r.personId, removedPledgeCents, removedOverrunCents,
        removedPurchaseCents: purchases.reduce((s,p) => s+p.cents,0), purchases, deliveryRemoved,
        before: getRecipientTotals(r), after: getRecipientTotals(updated) });
    }
    return updated;
  });
  const result = { ...edition, people: edition.people.filter(p => p.id !== personId), recipients };
  if (!isChristmasEditionList([result])) return { ok: false, reason: "Retrait invalide." };
  return { ok: true, reference: JSON.stringify(edition), personId, edition: result,
    impact: { removedRecipientId: removedRecipient?.personId ?? null, removedRecipient, affected } };
}

export function applyPersonRemoval(edition: ChristmasEdition, plan: RemovalPlan): EditionResult {
  if (JSON.stringify(edition) !== plan.reference) return fail("L’édition a changé. Vérifie le nouvel aperçu.");
  // Recompute from the current edition rather than trusting caller-supplied output.
  const current = planPersonRemoval(edition, plan.personId);
  return current.ok ? { ok: true, edition: current.edition } : current;
}
