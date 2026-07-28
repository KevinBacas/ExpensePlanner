import { STORAGE_KEY } from "./constants";
import type { Entry, EntryInput } from "./types";

// Store externe simple pour synchroniser les entrées avec le localStorage.
// Utilisé via useSyncExternalStore côté React.

let entries: Entry[] = [];
let initialized = false;
const listeners = new Set<() => void>();

const EMPTY: Entry[] = [];

function load(): Entry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as Entry[];
  } catch {
    return [];
  }
}

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Quota dépassé ou stockage indisponible : on ignore silencieusement.
  }
}

function ensureInitialized(): void {
  if (!initialized && typeof window !== "undefined") {
    entries = load();
    initialized = true;
  }
}

function emit(): void {
  persist();
  for (const listener of listeners) listener();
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

export function addEntryToStore(entry: Entry): void {
  ensureInitialized();
  entries = [...entries, entry];
  emit();
}

export function removeEntryFromStore(id: string): void {
  ensureInitialized();
  entries = entries.filter((e) => e.id !== id);
  emit();
}

export function updateEntryInStore(id: string, input: EntryInput): void {
  ensureInitialized();
  const entry = entries.find((candidate) => candidate.id === id);
  if (!entry) {
    throw new Error(`Impossible de modifier l'entrée ${id} : elle est introuvable.`);
  }

  entries = entries.map((candidate) =>
    candidate.id === id ? { ...entry, ...input } : candidate,
  );
  emit();
}
