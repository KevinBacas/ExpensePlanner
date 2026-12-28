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
      purchases: [{ id: "gift", label: "Livre", payments: [{ personId: "papa", cents: 1500 }] }],
      overrunShares: [],
      delivery: { method: "envelope", paidById: "papa" },
    }],
  };
}

test("round trips Christmas editions and updates one year", async () => {
  const localStorage = storage();
  const writer = createChristmasStore(() => localStorage);
  assert.equal(await writer.saveEdition(edition()), "saved");
  assert.equal(await writer.saveEdition(edition(2027)), "saved");
  const changed = edition();
  changed.people[0].name = "Paul";
  assert.equal(await writer.saveEdition(changed), "saved");
  const reader = createChristmasStore(() => localStorage);
  assert.deepEqual(reader.getSnapshot(), { status: "ready", editions: [changed, edition(2027)] });
  assert.deepEqual(parseChristmasBackup(serializeChristmasBackup(reader.getSnapshot().editions)), [changed, edition(2027)]);
});

test("preserves earlier data on failed and stale writes", async () => {
  const localStorage = storage();
  const writer = createChristmasStore(() => localStorage);
  const oldWriter = createChristmasStore(() => localStorage);
  const stale = oldWriter.getSnapshot();
  assert.equal(await writer.saveEdition(edition()), "saved");
  const previous = writer.getSnapshot();
  const previousValue = localStorage.getItem(CHRISTMAS_STORAGE_KEY);
  assert.equal(await oldWriter.saveEdition(edition(2027), stale), "changed");
  assert.equal(await oldWriter.restore([edition(2027)], stale), "changed");
  localStorage.failWrites();
  assert.equal(await writer.saveEdition(edition(2027)), "failed");
  assert.equal(await writer.restore([edition(2027)]), "failed");
  assert.equal(writer.getSnapshot(), previous);
  assert.equal(localStorage.getItem(CHRISTMAS_STORAGE_KEY), previousValue);
});

test("rejects dangling person references, duplicates and incompatible backups", async () => {
  const localStorage = storage();
  const writer = createChristmasStore(() => localStorage);
  await writer.saveEdition(edition());
  const before = localStorage.getItem(CHRISTMAS_STORAGE_KEY);

  const missingPayer = edition();
  missingPayer.recipients[0].purchases[0].payments[0].personId = "missing";
  const fractional = edition();
  fractional.recipients[0].pledges[0].cents = 1.5;
  const selfDelivery = edition();
  selfDelivery.recipients[0].delivery = { method: "transfer", paidById: "lea" };
  const duplicatePledge = edition();
  duplicatePledge.recipients[0].pledges.push({ personId: "papa", cents: 2 });
  for (const invalid of [[missingPayer], [fractional], [selfDelivery], [duplicatePledge], [edition(), edition()]]) {
    assert.throws(() => parseChristmasBackup(serializeChristmasBackup(invalid)));
    assert.equal(await writer.restore(invalid), "invalid");
  }
  assert.throws(() => parseChristmasBackup('{"version":1,"entries":[]}'));
  assert.equal(localStorage.getItem(CHRISTMAS_STORAGE_KEY), before);
});

test("allows a confirmed restore to recover from invalid storage", async () => {
  const localStorage = storage();
  localStorage.setItem(CHRISTMAS_STORAGE_KEY, "{");
  const writer = createChristmasStore(() => localStorage);
  assert.equal(writer.getSnapshot().status, "invalid");
  assert.equal(await writer.saveEdition(edition()), "invalid");
  assert.equal(await writer.restore([edition()]), "saved");
  assert.deepEqual(writer.getSnapshot(), { status: "ready", editions: [edition()] });
});

test("loads a version 1 backup and preserves split payments in version 2", async () => {
  const legacyEdition = {
    ...edition(),
    recipients: [{
      ...edition().recipients[0],
      purchases: [{ id: "gift", label: "Livre", paidById: "papa", cents: 1500 }],
    }],
  };
  const legacy = JSON.stringify({ format: "expense-planner/christmas", version: 1, editions: [legacyEdition] });
  const localStorage = storage();
  localStorage.setItem(CHRISTMAS_STORAGE_KEY, legacy);
  const writer = createChristmasStore(() => localStorage);
  const imported = writer.getSnapshot().editions[0];
  const purchase = imported.recipients[0].purchases[0];
  assert.deepEqual(purchase, { id: "gift", label: "Livre", payments: [{ personId: "papa", cents: 1500 }] });
  assert.deepEqual(parseChristmasBackup(legacy), [imported]);

  const updated = edition();
  updated.recipients[0].purchases[0].payments = [{ personId: "papa", cents: 700 }, { personId: "lea", cents: 800 }];
  assert.equal(await writer.saveEdition(updated), "saved");
  const persisted = localStorage.getItem(CHRISTMAS_STORAGE_KEY)!;
  assert.equal(JSON.parse(persisted).version, 2);
  assert.deepEqual(parseChristmasBackup(persisted), [updated]);
});

test("rejects a purchase without payments or with the same buyer twice", () => {
  const updated = edition();
  const purchase = updated.recipients[0].purchases[0];
  purchase.payments = [];
  assert.throws(() => parseChristmasBackup(serializeChristmasBackup([updated])));
  purchase.payments = [{ personId: "papa", cents: 900 }, { personId: "papa", cents: 600 }];
  assert.throws(() => parseChristmasBackup(serializeChristmasBackup([updated])));
});

test("keeps historical funding on load and unrelated writes, rejects changed self funding", async () => {
  const localStorage = storage();
  const legacy = edition();
  legacy.recipients[0].pledges.push({ personId: "lea", cents: 100 });
  legacy.recipients[0].overrunShares.push({ personId: "lea", cents: 200 });
  const raw = serializeChristmasBackup([legacy]);
  localStorage.setItem(CHRISTMAS_STORAGE_KEY, raw);
  const writer = createChristmasStore(() => localStorage);
  assert.deepEqual(writer.getSnapshot().editions, [legacy]);
  assert.equal(localStorage.getItem(CHRISTMAS_STORAGE_KEY), raw);
  const renamed = structuredClone(legacy);
  renamed.people[0].name = "Père";
  assert.equal(await writer.saveEdition(renamed), "saved");
  const invalid = structuredClone(renamed);
  invalid.recipients[0].pledges[1].cents++;
  assert.equal(await writer.saveEdition(invalid), "invalid");
  const corrected = structuredClone(renamed);
  corrected.recipients[0].pledges.pop();
  assert.equal(await writer.saveEdition(corrected), "saved");
  assert.equal(await writer.saveEdition(renamed), "invalid");
});

test("dormant delivery is normalized in memory without a read write", async () => {
  const localStorage = storage();
  const old = edition();
  old.recipients[0].purchases[0].payments[0].cents = 2500;
  const raw = serializeChristmasBackup([old]);
  localStorage.setItem(CHRISTMAS_STORAGE_KEY, raw);
  const writer = createChristmasStore(() => localStorage);
  assert.equal(writer.getSnapshot().editions[0].recipients[0].delivery, null);
  assert.equal(localStorage.getItem(CHRISTMAS_STORAGE_KEY), raw);
  localStorage.failWrites();
  assert.equal(await writer.saveEdition(writer.getSnapshot().editions[0]), "failed");
  assert.equal(localStorage.getItem(CHRISTMAS_STORAGE_KEY), raw);
});

test("refreshes external changes, invalid data and storage clear without rewriting", async () => {
  const localStorage = storage();
  const store = createChristmasStore(() => localStorage);
  const initial = store.getSnapshot();
  let notifications = 0;
  const unsubscribe = store.subscribe(() => { notifications++; });
  const raw = serializeChristmasBackup([edition()]);
  localStorage.setItem(CHRISTMAS_STORAGE_KEY, raw);
  assert.notEqual(store.refresh(), initial);
  assert.deepEqual(store.getSnapshot().editions, [edition()]);
  assert.equal(await store.saveEdition(edition(2027), initial), "changed");
  const valid = store.getSnapshot();
  localStorage.setItem(CHRISTMAS_STORAGE_KEY, '{ "broken":');
  assert.equal(store.refresh().status, "invalid");
  assert.equal(store.getRawData(), '{ "broken":');
  assert.equal(await store.restore([], valid), "changed");
  assert.equal(localStorage.getItem(CHRISTMAS_STORAGE_KEY), '{ "broken":');
  localStorage.setItem(CHRISTMAS_STORAGE_KEY, "");
  assert.equal(store.refresh().status, "invalid");
  assert.equal(store.getRawData(), "");
  localStorage.setItem(CHRISTMAS_STORAGE_KEY, serializeChristmasBackup([]));
  assert.equal(store.refresh().status, "ready");
  assert.ok(notifications >= 4);
  unsubscribe();
});

test("retries inaccessible storage and rejects stale recovery confirmations", async () => {
  const localStorage = storage();
  let accessible = false;
  const store = createChristmasStore(() => {
    if (!accessible) throw new Error("Blocked");
    return localStorage;
  });
  assert.equal(store.getSnapshot().status, "unavailable");
  assert.equal(await store.restore([]), "failed");
  accessible = true;
  localStorage.setItem(CHRISTMAS_STORAGE_KEY, "broken");
  const invalid = store.refresh();
  assert.equal(invalid.status, "invalid");
  localStorage.setItem(CHRISTMAS_STORAGE_KEY, "another broken value");
  assert.equal(await store.restore([], invalid), "changed");
  assert.equal(store.getRawData(), "another broken value");
  assert.equal(await store.restore([], store.getSnapshot()), "saved");
  assert.deepEqual(store.getSnapshot().editions, []);
});

test("save, restore and reset recheck the reviewed snapshot after waiting for the lock", async () => {
  const localStorage = storage();
  const waiting: Array<() => void> = [];
  const writer = createChristmasStore(() => localStorage, operation =>
    new Promise(resolve => waiting.push(() => resolve(operation()))));
  const initial = writer.getSnapshot();
  const first = writer.saveEdition(edition());
  const second = writer.saveEdition(edition(2027));
  const restore = writer.restore([edition(2028)]);
  const reset = writer.restore([]);
  assert.equal(waiting.length, 4);
  assert.equal(writer.getSnapshot(), initial);
  assert.equal(localStorage.getItem(CHRISTMAS_STORAGE_KEY), null);
  for (const acquire of waiting) acquire();
  assert.deepEqual(await Promise.all([first, second, restore, reset]), ["saved", "changed", "changed", "changed"]);
  assert.deepEqual(parseChristmasBackup(localStorage.getItem(CHRISTMAS_STORAGE_KEY)!), [edition()]);
});

test("a rejected lock never falls back to writing without coordination", async () => {
  const localStorage = storage();
  const writer = createChristmasStore(() => localStorage, async () => { throw new Error("Denied"); });
  const initial = writer.getSnapshot();
  assert.equal(await writer.saveEdition(edition()), "failed");
  assert.equal(await writer.restore([edition()]), "failed");
  assert.equal(await writer.restore([]), "failed");
  assert.equal(writer.getSnapshot(), initial);
  assert.equal(localStorage.getItem(CHRISTMAS_STORAGE_KEY), null);
});
