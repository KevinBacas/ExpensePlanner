import { getFundingAnomalies, type FundingKind } from "./funding";
import type { ChristmasEdition, ChristmasRecipient, GiftDelivery, GiftPurchase } from "./types";

export interface RecipientTotals {
  plannedCents: number;
  spentCents: number;
  remainderCents: number;
  overrunCents: number;
}

interface SettlementIssueAmount {
  recipientId: string;
  cents: number;
}

export type SettlementIssue = SettlementIssueAmount & (
  | { reason: "funding-anomaly"; kind: FundingKind }
  | { reason: "missing-delivery" }
  | { reason: "unallocated-overrun"; remainingCents: number }
);

export interface PersonBalance {
  personId: string;
  cents: number;
}

export interface Reimbursement {
  fromId: string;
  toId: string;
  cents: number;
}

export interface GiftPayout extends GiftDelivery {
  recipientId: string;
  cents: number;
}

export type ChristmasSettlement =
  | { status: "pending"; issues: SettlementIssue[] }
  | { status: "ready"; balances: PersonBalance[]; reimbursements: Reimbursement[]; payouts: GiftPayout[] };

function sum(rows: { cents: number }[]): number {
  return rows.reduce((total, row) => total + row.cents, 0);
}

export function getPurchaseTotal(purchase: GiftPurchase): number {
  return sum(purchase.payments);
}

export function getRecipientTotals(recipient: ChristmasRecipient): RecipientTotals {
  const plannedCents = sum(recipient.pledges);
  const spentCents = recipient.purchases.reduce((total, purchase) => total + getPurchaseTotal(purchase), 0);
  return {
    plannedCents,
    spentCents,
    remainderCents: Math.max(plannedCents - spentCents, 0),
    overrunCents: Math.max(spentCents - plannedCents, 0),
  };
}

function getReimbursements(balances: PersonBalance[]): Reimbursement[] {
  const debtors = balances.filter(({ cents }) => cents < 0)
    .map(({ personId, cents }) => ({ personId, remaining: -cents }));
  const creditors = balances.filter(({ cents }) => cents > 0)
    .map(({ personId, cents }) => ({ personId, remaining: cents }));
  debtors.sort((first, second) => second.remaining - first.remaining);
  creditors.sort((first, second) => second.remaining - first.remaining);

  const reimbursements: Reimbursement[] = [];
  let debtorIndex = 0;
  let creditorIndex = 0;
  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];
    const cents = Math.min(debtor.remaining, creditor.remaining);
    reimbursements.push({ fromId: debtor.personId, toId: creditor.personId, cents });
    debtor.remaining -= cents;
    creditor.remaining -= cents;
    if (debtor.remaining === 0) debtorIndex++;
    if (creditor.remaining === 0) creditorIndex++;
  }

  return reimbursements;
}

export function buildChristmasSettlement(edition: ChristmasEdition): ChristmasSettlement {
  const balances = new Map(edition.people.map(({ id }) => [id, 0]));
  const issues: SettlementIssue[] = [];
  const payouts: GiftPayout[] = [];
  for (const anomaly of getFundingAnomalies(edition)) {
    issues.push({ recipientId: anomaly.recipientId, reason: "funding-anomaly", kind: anomaly.kind, cents: anomaly.cents });
  }

  function addToBalance(personId: string, cents: number) {
    balances.set(personId, (balances.get(personId) ?? 0) + cents);
  }

  for (const recipient of edition.recipients) {
    const { personId: recipientId, pledges, purchases, overrunShares, delivery } = recipient;
    const { overrunCents, remainderCents } = getRecipientTotals(recipient);
    for (const pledge of pledges) addToBalance(pledge.personId, -pledge.cents);
    for (const purchase of purchases) {
      for (const payment of purchase.payments) addToBalance(payment.personId, payment.cents);
    }

    const remainingCents = overrunCents - sum(overrunShares);
    if (remainingCents !== 0) {
      issues.push({ recipientId, reason: "unallocated-overrun", cents: overrunCents, remainingCents });
    } else {
      for (const share of overrunShares) addToBalance(share.personId, -share.cents);
    }

    if (remainderCents > 0) {
      if (delivery === null) {
        issues.push({ recipientId, reason: "missing-delivery", cents: remainderCents });
      } else {
        payouts.push({ ...delivery, recipientId, cents: remainderCents });
        addToBalance(delivery.paidById, remainderCents);
      }
    }
  }

  if (issues.length > 0) return { status: "pending", issues };
  const personBalances = Array.from(balances, ([personId, cents]) => ({ personId, cents }));
  return {
    status: "ready",
    balances: personBalances,
    reimbursements: getReimbursements(personBalances),
    payouts,
  };
}
