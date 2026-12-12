import assert from "node:assert/strict";
import { test } from "node:test";
import { parseChristmasBackup, serializeChristmasBackup } from "./backup";
import { CHRISTMAS_STORAGE_KEY, createChristmasStore } from "./store";
import type { ChristmasEdition } from "./types";

function storage() {
  const values = new Map<string, string>();
  let writeFails = false;
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem(key: string, value: string) {
      if (writeFails) throw new Error("Quota exceeded");
      values.set(key, value);
    },
    failWrites: () => { writeFails = true; },
  };
}

function edition(year = 2026): ChristmasEdition {
  return {
    year,
    people: [{ id: "papa", name: "Papa" }, { id: "lea", name: "Léa" }],
    recipients: [{
      personId: "lea",
      pledges: [{ personId: "papa", cents: 2000 }],
      purchases: [{ id: "gift", label: "Livre", paidById: "papa", cents: 1500 }],
      overrunShares: [],
      delivery: { method: "envelope", paidById: "papa" },
    }],
  };
}

test("round trips Christmas editions and updates one year", () => {
  const localStorage = storage();
  const writer = createChristmasStore(() => localStorage);
  assert.equal(writer.saveEdition(edition()), "saved");
  assert.equal(writer.saveEdition(edition(2027)), "saved");
  const changed = edition();
  changed.people[0].name = "Paul";
  assert.equal(writer.saveEdition(changed), "saved");
  const reader = createChristmasStore(() => localStorage);
  assert.deepEqual(reader.getSnapshot(), { status: "ready", editions: [changed, edition(2027)] });
  assert.deepEqual(parseChristmasBackup(serializeChristmasBackup(reader.getSnapshot().editions)), [changed, edition(2027)]);
});

test("preserves earlier data on failed and stale writes", () => {
  const localStorage = storage();
  const writer = createChristmasStore(() => localStorage);
  const oldWriter = createChristmasStore(() => localStorage);
  oldWriter.getSnapshot();
  assert.equal(writer.saveEdition(edition()), "saved");
  const previous = writer.getSnapshot();
  const previousValue = localStorage.getItem(CHRISTMAS_STORAGE_KEY);
  assert.equal(oldWriter.saveEdition(edition(2027)), "changed");
  assert.equal(oldWriter.restore([edition(2027)]), "changed");
  localStorage.failWrites();
  assert.equal(writer.saveEdition(edition(2027)), "failed");
  assert.equal(writer.restore([edition(2027)]), "failed");
  assert.equal(writer.getSnapshot(), previous);
  assert.equal(localStorage.getItem(CHRISTMAS_STORAGE_KEY), previousValue);
});

test("rejects dangling person references, duplicates and incompatible backups", () => {
  const localStorage = storage();
  const writer = createChristmasStore(() => localStorage);
  writer.saveEdition(edition());
  const before = localStorage.getItem(CHRISTMAS_STORAGE_KEY);

  const missingPayer = edition();
  missingPayer.recipients[0].purchases[0].paidById = "missing";
  const fractional = edition();
  fractional.recipients[0].pledges[0].cents = 1.5;
  const selfDelivery = edition();
  selfDelivery.recipients[0].delivery = { method: "transfer", paidById: "lea" };
  const duplicatePledge = edition();
  duplicatePledge.recipients[0].pledges.push({ personId: "papa", cents: 2 });
  for (const invalid of [[missingPayer], [fractional], [selfDelivery], [duplicatePledge], [edition(), edition()]]) {
    assert.throws(() => parseChristmasBackup(serializeChristmasBackup(invalid)));
    assert.equal(writer.restore(invalid), "invalid");
  }
  assert.throws(() => parseChristmasBackup('{"version":1,"entries":[]}'));
  assert.equal(localStorage.getItem(CHRISTMAS_STORAGE_KEY), before);
});

test("allows a confirmed restore to recover from invalid storage", () => {
  const localStorage = storage();
  localStorage.setItem(CHRISTMAS_STORAGE_KEY, "{");
  const writer = createChristmasStore(() => localStorage);
  assert.equal(writer.getSnapshot().status, "invalid");
  assert.equal(writer.saveEdition(edition()), "invalid");
  assert.equal(writer.restore([edition()]), "saved");
  assert.deepEqual(writer.getSnapshot(), { status: "ready", editions: [edition()] });
});
