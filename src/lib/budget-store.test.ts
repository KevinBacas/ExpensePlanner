import assert from "node:assert/strict";
import test from "node:test";
import { parseBudgetBackup, serializeBudgetBackup } from "./budget-backup";
import { STORAGE_KEY } from "./constants";
import { createBudgetStore, type BudgetLock } from "./store";
import type { Entry, EntryInput } from "./types";

const input: EntryInput = { type: "expense", category: "Logement", label: "Loyer", amount: 100, frequency: "monthly" };
const first: Entry = { ...input, id: "a", createdAt: 1 };
const second: Entry = { ...input, id: "b", label: "Assurance", createdAt: 2 };

function environment(initial: string | null = null) {
  let raw = initial;
  let readFails = false;
  let writeFails = false;
  let supported = true;
  let nextId = 0;
  let tail = Promise.resolve();
  const events = new Set<() => void>();
  const lock: BudgetLock = (operation) => {
    const result = tail.then(operation);
    tail = result.then(() => undefined, () => undefined);
    return result;
  };
  const storage = {
    getItem(key: string) {
      assert.equal(key, STORAGE_KEY);
      if (readFails) throw new Error("read");
      return raw;
    },
    setItem(key: string, value: string) {
      assert.equal(key, STORAGE_KEY);
      if (writeFails) throw new Error("write");
      raw = value;
    },
  };
  function store() {
    return createBudgetStore({
      getStorage: () => storage,
      getLock: () => supported ? lock : null,
      subscribeToStorage: (listener) => {
        events.add(listener);
        return () => { events.delete(listener); };
      },
      createId: () => `id-${++nextId}`,
      now: () => 10,
    });
  }
  return {
    store,
    raw: () => raw,
    external(value: string | null) { raw = value; for (const listener of events) listener(); },
    failRead(value: boolean) { readFails = value; },
    failWrite(value: boolean) { writeFails = value; },
    support(value: boolean) { supported = value; },
  };
}

test("loads absent, empty and legacy data, preserving fractional cents", () => {
  for (const raw of [null, "[]"]) {
    const snapshot = environment(raw).store().getSnapshot();
    assert.equal(snapshot.status, "ready");
    assert.deepEqual(snapshot.entries, []);
    assert.equal(snapshot.version, raw);
  }
  const historical = { ...first, amount: 0.015 };
  const raw = JSON.stringify([historical]);
  const snapshot = environment(raw).store().getSnapshot();
  assert.equal(snapshot.status, "ready");
  assert.deepEqual(snapshot.entries, [historical]);
  assert.deepEqual(parseBudgetBackup(serializeBudgetBackup(snapshot.entries)), [historical]);
});

test("invalid readable data is retained verbatim and cannot be mutated normally", async () => {
  for (const raw of ["", "{", "{}", "[null]", JSON.stringify([{ ...first, type: "other" }]),
    JSON.stringify([{ ...first, frequency: "other" }]), JSON.stringify([first, first]),
    JSON.stringify([{ ...first, amount: 1e15 }])]) {
    const env = environment(raw);
    const store = env.store();
    const snapshot = store.getSnapshot();
    assert.equal(snapshot.status, "invalid", raw);
    assert.equal(snapshot.raw, raw);
    assert.equal(snapshot.version, raw);
    assert.deepEqual(await store.addEntry(input), { status: "invalid", reason: "storage" });
    assert.equal(env.raw(), raw);
  }
});

test("backup validates structure, duplicate ids and annual safe range", () => {
  for (const entries of [[null], [first, first], [{ ...first, amount: 1e15 }],
    [{ ...first, amount: Number.MAX_SAFE_INTEGER / 100 / 12 }, { ...second, amount: 1 }]]) {
    assert.throws(() => parseBudgetBackup(JSON.stringify({ version: 1, entries })));
  }
  assert.throws(() => parseBudgetBackup(JSON.stringify({ format: "expense-planner/christmas", version: 2, editions: [] })));
});

test("failed writes do not publish drafts, and retry succeeds", async () => {
  const env = environment(JSON.stringify([first]));
  const store = env.store();
  let notifications = 0;
  const unsubscribe = store.subscribe(() => notifications++);
  const before = store.getSnapshot();
  env.failWrite(true);
  assert.deepEqual(await store.addEntry(input), { status: "failed" });
  assert.equal(store.getSnapshot(), before);
  assert.equal(notifications, 0);
  assert.equal(env.raw(), JSON.stringify([first]));
  env.failWrite(false);
  const result = await store.addEntry(input);
  assert.deepEqual(result, { status: "saved", entryId: store.getSnapshot().entries[1].id });
  assert.equal(notifications, 1);
  assert.equal(store.getSnapshot().entries.length, 2);
  unsubscribe();
});

test("storage and lock unavailable suspend writes; refresh and external clear recover", async () => {
  const env = environment(JSON.stringify([first]));
  const store = env.store();
  const unsubscribe = store.subscribe(() => {});
  assert.equal(store.getSnapshot().status, "ready");
  env.failRead(true);
  store.refresh();
  assert.equal(store.getSnapshot().status, "unavailable");
  assert.deepEqual(store.getSnapshot().entries, [first]);
  assert.equal(store.getSnapshot().hasKnownBudget, true);
  assert.deepEqual(await store.addEntry(input), { status: "unavailable" });
  env.failRead(false);
  env.support(false);
  store.refresh();
  assert.equal(store.getSnapshot().status, "ready");
  assert.equal(store.getSnapshot().canWrite, false);
  assert.deepEqual(await store.addEntry(input), { status: "unsupported" });
  env.support(true);
  env.external(null);
  assert.deepEqual(store.getSnapshot().entries, []);
  assert.equal(store.getSnapshot().version, null);
  unsubscribe();
});

test("two stores merge simultaneous independent additions and edits", async () => {
  const env = environment(JSON.stringify([first, second]));
  const a = env.store();
  const b = env.store();
  a.subscribe(() => {});
  b.subscribe(() => {});
  const results = await Promise.all([
    a.updateEntry(first, { ...input, amount: 200 }),
    b.updateEntry(second, { ...input, label: "Nouvelle assurance" }),
    a.addEntry(input),
    b.addEntry({ ...input, type: "saving" }),
  ]);
  const saved = JSON.parse(env.raw()!);
  assert.deepEqual(results, [
    { status: "saved" }, { status: "saved" },
    { status: "saved", entryId: saved[2].id },
    { status: "saved", entryId: saved[3].id },
  ]);
  assert.equal(saved.length, 4);
  assert.equal(saved[0].amount, 200);
  assert.equal(saved[1].label, "Nouvelle assurance");
  assert.notEqual(saved[2].id, saved[3].id);
});

test("same-entry conflicts are rechecked, including concurrent deletion", async () => {
  const env = environment(JSON.stringify([first, second]));
  const a = env.store();
  const b = env.store();
  assert.deepEqual(await a.updateEntry(first, { ...input, amount: 200 }), { status: "saved" });
  const changed = { ...first, amount: 200 };
  assert.deepEqual(await b.updateEntry(first, { ...input, label: "Mon loyer" }), { status: "conflict", current: changed });
  assert.deepEqual(await a.updateEntry(changed, { ...input, amount: 300 }), { status: "saved" });
  assert.deepEqual(await b.updateEntry(changed, { ...input, label: "Mon loyer" }), { status: "conflict", current: { ...first, amount: 300 } });
  assert.deepEqual(await a.removeEntry({ ...first, amount: 300 }), { status: "saved" });
  assert.deepEqual(await b.updateEntry(first, input), { status: "conflict", current: null });
  assert.deepEqual(await b.removeEntry(first), { status: "unchanged" });
  assert.deepEqual(JSON.parse(env.raw()!), [second]);
});

test("restore and reset compare complete versions even for corrupt data", async () => {
  const env = environment("{broken");
  const a = env.store();
  const b = env.store();
  const original = a.getSnapshot().version as string;
  assert.deepEqual(await b.restoreEntries([first], original), { status: "saved" });
  const result = await a.resetBudget(original);
  assert.equal(result.status, "changed");
  if (result.status !== "changed") throw new Error("expected changed");
  assert.deepEqual(result.snapshot.entries, [first]);
  env.failWrite(true);
  assert.deepEqual(await a.resetBudget(result.snapshot.version!), { status: "failed" });
  assert.deepEqual(JSON.parse(env.raw()!), [first]);
  env.failWrite(false);
  assert.deepEqual(await a.resetBudget(result.snapshot.version!), { status: "saved" });
  assert.equal(env.raw(), "[]");
});

test("rejects invalid input and unsafe aggregate without changing persisted budget", async () => {
  const env = environment(JSON.stringify([first]));
  const store = env.store();
  assert.deepEqual(await store.addEntry({ ...input, amount: Infinity }), { status: "invalid", reason: "input" });
  assert.deepEqual(await store.addEntry({ ...input, amount: Number.MAX_SAFE_INTEGER / 100 / 12 }), { status: "invalid", reason: "input" });
  assert.deepEqual(await store.restoreEntries([first, first], store.getSnapshot().version as string), { status: "invalid", reason: "input" });
  assert.equal(env.raw(), JSON.stringify([first]));
});

test("failed write still publishes the latest readable version from another tab", async () => {
  const env = environment(JSON.stringify([first]));
  const a = env.store();
  const b = env.store();
  a.subscribe(() => {});
  assert.deepEqual(a.getSnapshot().entries, [first]);
  assert.equal((await b.addEntry({ ...input, label: "Autre" })).status, "saved");
  env.failWrite(true);
  assert.deepEqual(await a.updateEntry(first, { ...input, amount: 300 }), { status: "failed" });
  assert.equal(a.getSnapshot().entries.length, 2);
  assert.equal(a.getSnapshot().entries[0].amount, 100);
  assert.equal(a.getSnapshot().version, env.raw());
});

test("unchanged operations do not write or notify", async () => {
  const env = environment(JSON.stringify([first]));
  const store = env.store();
  let notifications = 0;
  store.subscribe(() => notifications++);
  env.failWrite(true);
  assert.deepEqual(await store.updateEntry(first, input), { status: "unchanged" });
  assert.deepEqual(await store.removeEntry(second), { status: "unchanged" });
  assert.equal(notifications, 0);
});

test("a replacement is rechecked after each confirmation", async () => {
  const env = environment(JSON.stringify([first]));
  const a = env.store();
  const b = env.store();
  const original = a.getSnapshot().version as string;
  await b.addEntry(input);
  const changed = await a.restoreEntries([second], original);
  assert.equal(changed.status, "changed");
  if (changed.status !== "changed") throw new Error("expected changed");
  await b.addEntry(input);
  const changedAgain = await a.restoreEntries([second], changed.snapshot.version!);
  assert.equal(changedAgain.status, "changed");
  assert.equal(JSON.parse(env.raw()!).length, 3);
});
