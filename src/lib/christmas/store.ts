import { isAllowedTransition, normalizeEdition } from "./edition";
import { isChristmasEditionList, parseChristmasBackup, serializeChristmasBackup } from "./backup";
import type { ChristmasEdition } from "./types";

export const CHRISTMAS_STORAGE_KEY = "couple-expense-preview:christmas:v1";

export interface ChristmasStoreSnapshot {
  status: "loading" | "ready" | "invalid" | "unavailable";
  editions: ChristmasEdition[];
}

export type ChristmasWriteResult = "saved" | "changed" | "invalid" | "failed";

export interface ChristmasStore {
  getSnapshot: () => ChristmasStoreSnapshot;
  subscribe: (listener: () => void) => () => void;
  saveEdition: (edition: ChristmasEdition) => ChristmasWriteResult;
  restore: (editions: ChristmasEdition[]) => ChristmasWriteResult;
}

const SERVER_SNAPSHOT: ChristmasStoreSnapshot = { status: "loading", editions: [] };

export function getChristmasServerSnapshot(): ChristmasStoreSnapshot {
  return SERVER_SNAPSHOT;
}

export function createChristmasStore(getStorage: () => Pick<Storage, "getItem" | "setItem">): ChristmasStore {
  const listeners = new Set<() => void>();
  let snapshot = SERVER_SNAPSHOT;
  let saved: string | null = null;

  function getSnapshot(): ChristmasStoreSnapshot {
    if (snapshot.status !== "loading") return snapshot;

    try {
      saved = getStorage().getItem(CHRISTMAS_STORAGE_KEY);
    } catch {
      snapshot = { status: "unavailable", editions: [] };
      return snapshot;
    }

    try {
      snapshot = { status: "ready", editions: saved === null ? [] : parseChristmasBackup(saved) };
    } catch {
      snapshot = { status: "invalid", editions: [] };
    }
    return snapshot;
  }

  function restore(editions: ChristmasEdition[]): ChristmasWriteResult {
    if (getSnapshot().status === "unavailable") return "failed";
    if (!isChristmasEditionList(editions)) return "invalid";

    editions = editions.map(normalizeEdition);
    try {
      const storage = getStorage();
      if (storage.getItem(CHRISTMAS_STORAGE_KEY) !== saved) return "changed";
      const serialized = serializeChristmasBackup(editions);
      storage.setItem(CHRISTMAS_STORAGE_KEY, serialized);
      saved = serialized;
    } catch {
      return "failed";
    }

    snapshot = { status: "ready", editions };
    for (const listener of listeners) listener();
    return "saved";
  }

  return {
    getSnapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    saveEdition(edition) {
      const current = getSnapshot();
      if (current.status !== "ready") return current.status === "invalid" ? "invalid" : "failed";
      if (!isChristmasEditionList([edition])) return "invalid";
      if (!isAllowedTransition(current.editions.find(({ year }) => year === edition.year), edition)) return "invalid";
      const editions = current.editions.some(({ year }) => year === edition.year)
        ? current.editions.map((existing) => existing.year === edition.year ? edition : existing)
        : [...current.editions, edition];
      return restore(editions);
    },
    restore,
  };
}

export const christmasStore = createChristmasStore(() => window.localStorage);
