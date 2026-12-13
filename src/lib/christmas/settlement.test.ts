import assert from "node:assert/strict";
import { test } from "node:test";
import { parseEuroCents } from "./money";
import { buildChristmasSettlement, getRecipientTotals } from "./settlement";
import type { ChristmasEdition, ChristmasRecipient } from "./types";

function lea(): ChristmasRecipient {
  return {
    personId: "lea",
    pledges: [{ personId: "maman", cents: 4000 }, { personId: "papa", cents: 3000 }, { personId: "moi", cents: 3000 }],
    purchases: [{ id: "gift", label: "Cadeau", payments: [{ personId: "moi", cents: 8000 }] }],
    overrunShares: [],
    delivery: { method: "envelope", paidById: "moi" },
  };
}

function edition(...recipients: ChristmasRecipient[]): ChristmasEdition {
  const people = ["maman", "papa", "moi", "lea", "noe"].map((id) => ({ id, name: id }));
  return { year: 2026, people, recipients };
}

test("balances the Léa example for either delivery payer", () => {
  const recipient = lea();
  const envelope = buildChristmasSettlement(edition(recipient));
  assert.equal(envelope.status, "ready");
  assert.deepEqual(envelope.reimbursements, [
    { fromId: "maman", toId: "moi", cents: 4000 },
    { fromId: "papa", toId: "moi", cents: 3000 },
  ]);
  assert.deepEqual(envelope.payouts, [{ recipientId: "lea", paidById: "moi", method: "envelope", cents: 2000 }]);

  const transfer = buildChristmasSettlement(edition({ ...recipient, delivery: { method: "transfer", paidById: "papa" } }));
  assert.equal(transfer.status, "ready");
  assert.deepEqual(transfer.reimbursements, [
    { fromId: "maman", toId: "moi", cents: 4000 },
    { fromId: "papa", toId: "moi", cents: 1000 },
  ]);
  assert.deepEqual(transfer.payouts, [{ recipientId: "lea", paidById: "papa", method: "transfer", cents: 2000 }]);
});

function otherGift(pledger: string, buyer: string, cents: number): ChristmasRecipient {
  return {
    personId: "noe",
    pledges: [{ personId: pledger, cents }],
    purchases: [{ id: "book", label: "Livre", payments: [{ personId: buyer, cents }] }],
    overrunShares: [],
    delivery: null,
  };
}

test("nets across recipients", () => {
  const result = buildChristmasSettlement(edition(lea(), otherGift("moi", "papa", 2500)));
  assert.equal(result.status, "ready");
  assert.deepEqual(result.reimbursements, [
    { fromId: "maman", toId: "moi", cents: 4000 },
    { fromId: "papa", toId: "moi", cents: 500 },
  ]);
  assert.equal(result.payouts[0]?.cents, 2000);
});

test("keeps recipient payout separate when the recipient also contributes", () => {
  const result = buildChristmasSettlement(edition(lea(), otherGift("lea", "moi", 1000)));
  assert.equal(result.status, "ready");
  assert.deepEqual(result.reimbursements.at(-1), { fromId: "lea", toId: "moi", cents: 1000 });
  assert.deepEqual(result.payouts, [{ recipientId: "lea", paidById: "moi", method: "envelope", cents: 2000 }]);
});

test("requires updated overrun shares without using another gift's remainder", () => {
  const recipient = otherGift("papa", "moi", 10000);
  recipient.purchases[0].payments[0].cents = 12000;
  recipient.overrunShares = [{ personId: "maman", cents: 1000 }, { personId: "papa", cents: 1000 }];
  assert.equal(buildChristmasSettlement(edition(lea(), recipient)).status, "ready");
  recipient.purchases[0].payments[0].cents = 12100;
  assert.deepEqual(buildChristmasSettlement(edition(lea(), recipient)), {
    status: "pending",
    issues: [{ recipientId: "noe", reason: "unallocated-overrun", cents: 2100, remainingCents: 100 }],
  });
});

test("handles money at the cent", () => {
  assert.equal(parseEuroCents("0,10"), 10);
  assert.equal(parseEuroCents("0.20"), 20);
  assert.equal(parseEuroCents("1,005"), null);
  assert.equal(parseEuroCents("-1"), null);
  const recipient = otherGift("papa", "moi", 30);
  recipient.purchases = [
    { id: "a", label: "A", payments: [{ personId: "moi", cents: 10 }] },
    { id: "b", label: "B", payments: [{ personId: "maman", cents: 20 }] },
  ];
  assert.deepEqual(getRecipientTotals(recipient), { plannedCents: 30, spentCents: 30, remainderCents: 0, overrunCents: 0 });
  const result = buildChristmasSettlement(edition(recipient));
  assert.equal(result.status, "ready");
  assert.deepEqual(result.payouts, []);
});

test("requires delivery for positive remainders and handles an entirely cash gift", () => {
  const recipient = otherGift("papa", "moi", 2000);
  recipient.purchases = [];
  assert.deepEqual(buildChristmasSettlement(edition(recipient)), {
    status: "pending",
    issues: [{ recipientId: "noe", reason: "missing-delivery", cents: 2000 }],
  });
  recipient.delivery = { method: "envelope", paidById: "papa" };
  const result = buildChristmasSettlement(edition(recipient));
  assert.equal(result.status, "ready");
  assert.deepEqual(result.payouts, [{ recipientId: "noe", paidById: "papa", method: "envelope", cents: 2000 }]);
  assert.deepEqual(result.reimbursements, []);
});

test("keeps assigned overrun shares visible when the overrun disappears", () => {
  const recipient = otherGift("papa", "moi", 10000);
  recipient.purchases[0].payments[0].cents = 10000;
  recipient.overrunShares = [{ personId: "maman", cents: 1000 }];
  assert.deepEqual(buildChristmasSettlement(edition(recipient)), {
    status: "pending",
    issues: [{ recipientId: "noe", reason: "unallocated-overrun", cents: 0, remainingCents: -1000 }],
  });
  recipient.purchases[0].payments[0].cents = 8000;
  assert.deepEqual(buildChristmasSettlement(edition(recipient)), {
    status: "pending",
    issues: [
      { recipientId: "noe", reason: "unallocated-overrun", cents: 0, remainingCents: -1000 },
      { recipientId: "noe", reason: "missing-delivery", cents: 2000 },
    ],
  });
});

test("reports the amount to remove from an over-allocated overrun", () => {
  const recipient = otherGift("papa", "moi", 10000);
  recipient.purchases[0].payments[0].cents = 11500;
  recipient.overrunShares = [{ personId: "maman", cents: 2000 }];
  assert.deepEqual(buildChristmasSettlement(edition(recipient)), {
    status: "pending",
    issues: [{ recipientId: "noe", reason: "unallocated-overrun", cents: 1500, remainingCents: -500 }],
  });
});

test("splits a gift purchase among the people who actually paid", () => {
  const recipient = lea();
  recipient.purchases = [{
    id: "gift",
    label: "Cadeau",
    payments: [{ personId: "papa", cents: 3000 }, { personId: "moi", cents: 5000 }],
  }];
  assert.deepEqual(getRecipientTotals(recipient), { plannedCents: 10000, spentCents: 8000, remainderCents: 2000, overrunCents: 0 });
  const result = buildChristmasSettlement(edition(recipient));
  assert.equal(result.status, "ready");
  assert.deepEqual(result.reimbursements, [{ fromId: "maman", toId: "moi", cents: 4000 }]);
  assert.equal(result.payouts[0]?.cents, 2000);
});
