import { STORAGE_KEY } from "./constants";
import type { Entry, EntryInput } from "./types";

// Store externe simple pour synchroniser les entrées avec le localStorage.
// Utilisé via useSyncExternalStore côté React.

let entries: Entry[] = [];
let initialized = false;
let persistenceFailed = false;
let savedBudget: string | null | undefined;
const listeners = new Set<() => void>();

const EMPTY: Entry[] = [];

function load(): Entry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    savedBudget = raw;
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as Entry[];
  } catch {
    return [];
  }
}

function persist(nextEntries: Entry[]): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = JSON.stringify(nextEntries);
    window.localStorage.setItem(STORAGE_KEY, raw);
    savedBudget = raw;
    return true;
  } catch {
    return false;
  }
}

function ensureInitialized(): void {
  if (!initialized && typeof window !== "undefined") {
    entries = load();
    initialized = true;
  }
}

function notify(): void {
  for (const listener of listeners) listener();
}

function saveChanges(nextEntries: Entry[]): void {
  entries = nextEntries;
  persistenceFailed = !persist(nextEntries);
  notify();
}

export function subscribe(listener: () => void): () => void {
  ensureInitialized();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSnapshot(): Entry[] {
  ensureInitialized();
  return entries;
}

export function getServerSnapshot(): Entry[] {
  return EMPTY;
}

export function hasPersistenceFailed(): boolean {
  return persistenceFailed;
}

export type RestoreResult = "restored" | "changed" | "failed";

export function restoreEntriesInStore(nextEntries: Entry[]): RestoreResult {
  if (typeof window === "undefined") return "failed";
  ensureInitialized();
  try {
    if (window.localStorage.getItem(STORAGE_KEY) !== savedBudget) return "changed";
  } catch {
    return "failed";
  }
  if (!persist(nextEntries)) return "failed";
  entries = nextEntries;
  persistenceFailed = false;
  notify();
  return "restored";
}

export function addEntryToStore(entry: Entry): void {
  ensureInitialized();
  saveChanges([...entries, entry]);
}

export function removeEntryFromStore(id: string): void {
  ensureInitialized();
  saveChanges(entries.filter((e) => e.id !== id));
}

export function updateEntryInStore(id: string, input: EntryInput): void {
  ensureInitialized();
  const entry = entries.find((candidate) => candidate.id === id);
  if (!entry) {
    throw new Error(`Impossible de modifier l'entrée ${id} : elle est introuvable.`);
  }

  saveChanges(entries.map((candidate) =>
    candidate.id === id ? { ...entry, ...input } : candidate,
  ));
}
