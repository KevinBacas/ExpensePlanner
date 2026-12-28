import { isAllowedTransition, normalizeEdition } from "./edition";
import { isChristmasEditionList, parseChristmasBackup, serializeChristmasBackup } from "./backup";
import type { ChristmasEdition } from "./types";

export const CHRISTMAS_STORAGE_KEY = "couple-expense-preview:christmas:v1";

export interface ChristmasStoreSnapshot {
  status: "loading" | "ready" | "invalid" | "unavailable";
  editions: ChristmasEdition[];
}

export type ChristmasWriteResult = "saved" | "changed" | "invalid" | "failed";

type ChristmasWrite =
  | { kind: "save"; edition: ChristmasEdition }
  | { kind: "restore"; editions: ChristmasEdition[] };

type ChristmasLock = (operation: () => ChristmasWriteResult) => Promise<ChristmasWriteResult>;

async function withChristmasWriteLock(operation: () => ChristmasWriteResult) {
  const locks = globalThis.navigator?.locks;
  if (!locks?.request) return operation();
  return locks.request(CHRISTMAS_STORAGE_KEY, { mode: "exclusive" }, operation);
}

export interface ChristmasStore {
  getSnapshot: () => ChristmasStoreSnapshot;
  subscribe: (listener: () => void) => () => void;
  refresh: () => ChristmasStoreSnapshot;
  isCurrent: (expected: ChristmasStoreSnapshot) => boolean;
  getRawData: () => string | null;
  saveEdition: (edition: ChristmasEdition, expected?: ChristmasStoreSnapshot) => Promise<ChristmasWriteResult>;
  restore: (editions: ChristmasEdition[], expected?: ChristmasStoreSnapshot) => Promise<ChristmasWriteResult>;
}

const SERVER_SNAPSHOT: ChristmasStoreSnapshot = { status: "loading", editions: [] };

export function getChristmasServerSnapshot(): ChristmasStoreSnapshot {
  return SERVER_SNAPSHOT;
}

export function createChristmasStore(
  getStorage: () => Pick<Storage, "getItem" | "setItem">,
  withLock: ChristmasLock = withChristmasWriteLock,
): ChristmasStore {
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

  function write(change: ChristmasWrite, expected: ChristmasStoreSnapshot): ChristmasWriteResult {
    if (!isCurrent(expected)) return "changed";
    if (expected.status === "unavailable") return "failed";

    let editions: ChristmasEdition[];
    if (change.kind === "save") {
      if (expected.status !== "ready") return "invalid";
      const { edition } = change;
      if (!isChristmasEditionList([edition])) return "invalid";
      const previous = expected.editions.find(({ year }) => year === edition.year);
      if (!isAllowedTransition(previous, edition)) return "invalid";
      editions = previous
        ? expected.editions.map(existing => existing === previous ? edition : existing)
        : [...expected.editions, edition];
    } else {
      editions = change.editions;
    }
    if (!isChristmasEditionList(editions)) return "invalid";
    editions = editions.map(normalizeEdition);
    try {
      const serialized = serializeChristmasBackup(editions);
      const storage = getStorage();
      if (storage.getItem(CHRISTMAS_STORAGE_KEY) !== saved) {
        refresh();
        return "changed";
      }
      storage.setItem(CHRISTMAS_STORAGE_KEY, serialized);
      saved = serialized;
    } catch {
      return "failed";
    }
    snapshot = { status: "ready", editions };
    notify();
    return "saved";
  }

  async function commit(change: ChristmasWrite, expected: ChristmasStoreSnapshot): Promise<ChristmasWriteResult> {
    try {
      return await withLock(() => write(change, expected));
    } catch {
      return "failed";
    }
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
      return commit({ kind: "save", edition }, expected);
    },
    restore(editions, expected = getSnapshot()) {
      return commit({ kind: "restore", editions }, expected);
    },
  };
}

export const christmasStore = createChristmasStore(() => window.localStorage);
