import { isAllowedTransition, normalizeEdition } from "./edition";
import { isChristmasEditionList, parseChristmasBackup, serializeChristmasBackup } from "./backup";
import type { ChristmasEdition } from "./types";

export const CHRISTMAS_STORAGE_KEY = "couple-expense-preview:christmas:v1";

// Keep the version check and the write in one critical section across tabs.
// Older browsers still check the stored version immediately before writing.
export async function withChristmasWriteLock<T>(operation: () => T): Promise<T> {
  if (!navigator.locks?.request) return operation();
  return navigator.locks.request(CHRISTMAS_STORAGE_KEY, { mode: "exclusive" }, operation);
}

export interface ChristmasStoreSnapshot {
  status: "loading" | "ready" | "invalid" | "unavailable";
  editions: ChristmasEdition[];
}

export type ChristmasWriteResult = "saved" | "changed" | "invalid" | "failed";

export interface ChristmasStore {
  getSnapshot: () => ChristmasStoreSnapshot;
  subscribe: (listener: () => void) => () => void;
  refresh: () => ChristmasStoreSnapshot;
  isCurrent: (expected: ChristmasStoreSnapshot) => boolean;
  getRawData: () => string | null;
  saveEdition: (edition: ChristmasEdition, expected?: ChristmasStoreSnapshot) => ChristmasWriteResult;
  restore: (editions: ChristmasEdition[], expected?: ChristmasStoreSnapshot) => ChristmasWriteResult;
}

const SERVER_SNAPSHOT: ChristmasStoreSnapshot = { status: "loading", editions: [] };

export function getChristmasServerSnapshot(): ChristmasStoreSnapshot {
  return SERVER_SNAPSHOT;
}

export function createChristmasStore(getStorage: () => Pick<Storage, "getItem" | "setItem">): ChristmasStore {
  const listeners = new Set<() => void>();
  let snapshot = SERVER_SNAPSHOT;
  let saved: string | null = null;

  function notify() {
    for (const listener of listeners) listener();
  }

  function read(): ChristmasStoreSnapshot {
    let raw: string | null;
    try {
      raw = getStorage().getItem(CHRISTMAS_STORAGE_KEY);
    } catch {
      if (snapshot.status !== "unavailable") snapshot = { status: "unavailable", editions: [] };
      return snapshot;
    }
    if (snapshot.status !== "loading" && snapshot.status !== "unavailable" && raw === saved) return snapshot;
    saved = raw;
    try {
      snapshot = { status: "ready", editions: raw === null ? [] : parseChristmasBackup(raw) };
    } catch {
      snapshot = { status: "invalid", editions: [] };
    }
    return snapshot;
  }

  function getSnapshot() {
    if (snapshot.status === "loading") read();
    return snapshot;
  }

  function refresh() {
    const previous = snapshot;
    read();
    if (snapshot !== previous) notify();
    return snapshot;
  }

  function isCurrent(expected: ChristmasStoreSnapshot) {
    return refresh() === expected;
  }

  function restore(editions: ChristmasEdition[], expected = getSnapshot()): ChristmasWriteResult {
    if (!isCurrent(expected)) return "changed";
    if (snapshot.status === "unavailable") return "failed";
    if (!isChristmasEditionList(editions)) return "invalid";
    editions = editions.map(normalizeEdition);
    try {
      const storage = getStorage();
      if (storage.getItem(CHRISTMAS_STORAGE_KEY) !== saved) {
        refresh();
        return "changed";
      }
      const serialized = serializeChristmasBackup(editions);
      storage.setItem(CHRISTMAS_STORAGE_KEY, serialized);
      saved = serialized;
    } catch {
      return "failed";
    }
    snapshot = { status: "ready", editions };
    notify();
    return "saved";
  }

  function onStorage(event: StorageEvent) {
    if (event.key === CHRISTMAS_STORAGE_KEY || event.key === null) refresh();
  }

  function onVisible() {
    if (document.visibilityState === "visible") refresh();
  }

  return {
    getSnapshot,
    refresh,
    isCurrent,
    getRawData: () => { refresh(); return snapshot.status === "unavailable" ? null : saved; },
    subscribe(listener) {
      if (listeners.size === 0 && typeof window !== "undefined") {
        window.addEventListener("storage", onStorage);
        window.addEventListener("pageshow", refresh);
        window.addEventListener("focus", refresh);
        document.addEventListener("visibilitychange", onVisible);
      }
      listeners.add(listener);
      refresh();
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0 && typeof window !== "undefined") {
          window.removeEventListener("storage", onStorage);
          window.removeEventListener("pageshow", refresh);
          window.removeEventListener("focus", refresh);
          document.removeEventListener("visibilitychange", onVisible);
        }
      };
    },
    saveEdition(edition, expected = getSnapshot()) {
      if (!isCurrent(expected)) return "changed";
      const current = getSnapshot();
      if (current.status !== "ready") return current.status === "invalid" ? "invalid" : "failed";
      if (!isChristmasEditionList([edition])) return "invalid";
      if (!isAllowedTransition(current.editions.find(({ year }) => year === edition.year), edition)) return "invalid";
      const editions = current.editions.some(({ year }) => year === edition.year)
        ? current.editions.map((existing) => existing.year === edition.year ? edition : existing)
        : [...current.editions, edition];
      return restore(editions, expected);
    },
    restore,
  };
}

export const christmasStore = createChristmasStore(() => window.localStorage);
