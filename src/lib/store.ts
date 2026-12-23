import { isBudgetEntryList } from "./budget-validation";
import { STORAGE_KEY } from "./constants";
import { createLocalId } from "./id";
import type { Entry, EntryInput } from "./types";

export interface BudgetStoreSnapshot {
  status: "loading" | "ready" | "invalid" | "unavailable";
  entries: Entry[];
  hasKnownBudget: boolean;
  canWrite: boolean;
  version: string | null | undefined;
  raw?: string;
}

export type BudgetWriteResult =
  | { status: "saved" | "unchanged"; entryId?: string }
  | { status: "conflict"; current: Entry | null }
  | { status: "changed"; snapshot: BudgetStoreSnapshot }
  | { status: "invalid"; reason: "storage" | "input" }
  | { status: "unavailable" | "unsupported" | "failed" };

export type BudgetLock = <T>(operation: () => T) => Promise<T>;

interface BudgetStoreOptions {
  getStorage: () => Pick<Storage, "getItem" | "setItem">;
  getLock: () => BudgetLock | null;
  subscribeToStorage?: (listener: () => void) => () => void;
  createId?: () => string;
  now?: () => number;
}

const SERVER_SNAPSHOT: BudgetStoreSnapshot = {
  status: "loading", entries: [], hasKnownBudget: false, canWrite: false, version: undefined,
};

export function getBudgetServerSnapshot(): BudgetStoreSnapshot {
  return SERVER_SNAPSHOT;
}

function sameEntry(a: Entry, b: Entry): boolean {
  return a.id === b.id && a.type === b.type && a.category === b.category &&
    a.label === b.label && a.amount === b.amount && a.frequency === b.frequency &&
    a.createdAt === b.createdAt;
}

function entryFields(input: EntryInput): EntryInput {
  return {
    type: input.type, category: input.category, label: input.label,
    amount: input.amount, frequency: input.frequency,
  };
}

export function createBudgetStore({
  getStorage, getLock, subscribeToStorage, createId = createLocalId, now = Date.now,
}: BudgetStoreOptions) {
  const listeners = new Set<() => void>();
  let snapshot = SERVER_SNAPSHOT;
  let knownEntries: Entry[] | undefined;
  let stopListening: (() => void) | undefined;

  function lockAvailable(): boolean {
    try { return getLock() !== null; } catch { return false; }
  }

  function publish(next: BudgetStoreSnapshot): void {
    // The raw value identifies ready and invalid snapshots, and is stable across reads.
    if (snapshot.status === next.status && snapshot.version === next.version &&
        snapshot.canWrite === next.canWrite && snapshot.hasKnownBudget === next.hasKnownBudget) return;
    snapshot = next;
    for (const listener of listeners) listener();
  }

  function read(): { raw: string | null; storage: Pick<Storage, "getItem" | "setItem"> } | null {
    let storage: Pick<Storage, "getItem" | "setItem">;
    let raw: string | null;
    try {
      storage = getStorage();
      raw = storage.getItem(STORAGE_KEY);
    } catch {
      publish({
        status: "unavailable", entries: knownEntries ?? [], hasKnownBudget: knownEntries !== undefined,
        canWrite: false, version: undefined,
      });
      return null;
    }

    const canWrite = lockAvailable();
    if (snapshot.version === raw && (snapshot.status === "ready" || snapshot.status === "invalid")) {
      if (snapshot.canWrite !== canWrite) publish({ ...snapshot, canWrite });
      return { raw, storage };
    }

    let entries: unknown;
    try { entries = raw === null ? [] : JSON.parse(raw); } catch { entries = undefined; }
    if (isBudgetEntryList(entries)) {
      knownEntries = entries;
      publish({ status: "ready", entries, hasKnownBudget: true, canWrite, version: raw });
    } else {
      publish({ status: "invalid", entries: [], hasKnownBudget: false, canWrite, version: raw, raw: raw ?? undefined });
    }
    return { raw, storage };
  }

  function refresh(): void { read(); }

  function getSnapshot(): BudgetStoreSnapshot {
    if (snapshot.status === "loading") read();
    return snapshot;
  }

  function subscribe(listener: () => void): () => void {
    if (listeners.size === 0) {
      stopListening = subscribeToStorage?.(refresh);
      // Re-read after attaching the listener to cover changes since the last subscriber.
      refresh();
    }
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) {
        stopListening?.();
        stopListening = undefined;
      }
    };
  }

  function persist(entries: Entry[], storage: Pick<Storage, "getItem" | "setItem">): BudgetWriteResult {
    if (!isBudgetEntryList(entries)) return { status: "invalid", reason: "input" };
    let raw: string;
    try {
      raw = JSON.stringify(entries);
      // Ensure the exact serialized value remains valid before writing it.
      if (!isBudgetEntryList(JSON.parse(raw))) return { status: "invalid", reason: "input" };
    } catch {
      return { status: "invalid", reason: "input" };
    }
    if (snapshot.version === raw) return { status: "unchanged" };
    try { storage.setItem(STORAGE_KEY, raw); } catch { return { status: "failed" }; }
    const saved: Entry[] = JSON.parse(raw);
    knownEntries = saved;
    publish({ status: "ready", entries: saved, hasKnownBudget: true, canWrite: true, version: raw });
    return { status: "saved" };
  }

  async function coordinated(
    operation: (storage: Pick<Storage, "getItem" | "setItem">, raw: string | null) => BudgetWriteResult,
  ): Promise<BudgetWriteResult> {
    let lock: BudgetLock | null;
    try { lock = getLock(); } catch { lock = null; }
    if (!lock) return { status: "unsupported" };
    try {
      return await lock(() => {
        const current = read();
        if (!current) return { status: "unavailable" } as const;
        return operation(current.storage, current.raw);
      });
    } catch {
      return { status: "failed" };
    }
  }

  function addEntryWithId(input: EntryInput): Promise<BudgetWriteResult> {
    const entry: Entry = { ...entryFields(input), id: createId(), createdAt: now() };
    return coordinated((storage) => {
      if (snapshot.status !== "ready") return { status: "invalid", reason: "storage" };
      const result = persist([...snapshot.entries, entry], storage);
      return result.status === "saved" ? { status: "saved", entryId: entry.id } : result;
    });
  }

  async function addEntry(input: EntryInput): Promise<BudgetWriteResult> {
    const result = await addEntryWithId(input);
    return result.status === "saved" ? { status: "saved" } : result;
  }

  function updateEntry(original: Entry, input: EntryInput): Promise<BudgetWriteResult> {
    const fields = entryFields(input);
    return coordinated((storage) => {
      if (snapshot.status !== "ready") return { status: "invalid", reason: "storage" };
      const current = snapshot.entries.find((entry) => entry.id === original.id) ?? null;
      if (!current || !sameEntry(current, original)) return { status: "conflict", current };
      const proposed: Entry = { ...current, ...fields };
      if (sameEntry(current, proposed)) return { status: "unchanged" };
      return persist(snapshot.entries.map((entry) => entry.id === original.id ? proposed : entry), storage);
    });
  }

  function removeEntry(original: Entry): Promise<BudgetWriteResult> {
    return coordinated((storage) => {
      if (snapshot.status !== "ready") return { status: "invalid", reason: "storage" };
      const current = snapshot.entries.find((entry) => entry.id === original.id) ?? null;
      if (!current) return { status: "unchanged" };
      if (!sameEntry(current, original)) return { status: "conflict", current };
      return persist(snapshot.entries.filter((entry) => entry.id !== original.id), storage);
    });
  }

  function restoreEntries(entries: Entry[], expectedVersion: string | null): Promise<BudgetWriteResult> {
    return coordinated((storage, raw) => {
      if (raw !== expectedVersion) return { status: "changed", snapshot };
      return persist(entries, storage);
    });
  }

  function resetBudget(expectedVersion: string | null): Promise<BudgetWriteResult> {
    return restoreEntries([], expectedVersion);
  }

  return { getSnapshot, subscribe, refresh, addEntry, addEntryWithId, updateEntry, removeEntry, restoreEntries, resetBudget };
}

export const budgetStore = createBudgetStore({
  getStorage: () => window.localStorage,
  getLock: () => {
    if (typeof navigator === "undefined" || !navigator.locks?.request) return null;
    return (operation) => navigator.locks.request(STORAGE_KEY, { mode: "exclusive" }, operation);
  },
  subscribeToStorage: (listener) => {
    if (typeof window === "undefined") return () => {};
    function onStorage(event: StorageEvent) {
      if (event.key === STORAGE_KEY || event.key === null) listener();
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  },
});
