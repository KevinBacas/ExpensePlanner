import { serializeChristmasBackup } from "@/lib/christmas/backup";
import type { ChristmasEdition } from "@/lib/christmas/types";
import { downloadTextFile } from "@/lib/download";
import type { ChristmasWriteResult } from "@/lib/christmas/store";
import type { ChristmasPerson } from "@/lib/christmas/types";

export const primaryAction = "inline-flex max-w-full min-h-11 wrap-anywhere disabled:cursor-not-allowed disabled:opacity-50 items-center justify-center rounded-lg bg-budget-accent px-4 text-sm font-semibold text-budget-on-accent hover:bg-budget-accent-hover";
export const secondaryAction = "inline-flex max-w-full min-h-11 wrap-anywhere disabled:cursor-not-allowed disabled:opacity-50 items-center justify-center rounded-lg border border-budget-line px-3 text-sm font-medium hover:bg-budget-subtle";
export const textAction = "inline-flex max-w-full min-h-11 wrap-anywhere disabled:cursor-not-allowed disabled:opacity-50 items-center justify-center rounded-lg px-2.5 text-sm font-medium text-budget-muted hover:bg-budget-subtle hover:text-budget-ink";
export const dangerAction = "inline-flex max-w-full min-h-11 wrap-anywhere disabled:cursor-not-allowed disabled:opacity-50 items-center justify-center rounded-lg bg-budget-danger px-4 text-sm font-semibold text-budget-on-danger hover:bg-budget-danger-hover";
export const field = "mt-1 min-h-11 w-full rounded-lg border border-budget-control bg-budget-surface px-3 text-base text-budget-ink sm:text-sm";
export const fieldLabel = "block text-sm font-medium";
export const dialogClass = "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] wrap-anywhere max-w-lg min-w-0 overflow-y-auto overscroll-contain rounded-2xl border border-budget-line bg-budget-surface p-4 text-budget-ink shadow-xl backdrop:bg-[#11261e]/60 sm:p-7";

export function getPersonNames(people: ChristmasPerson[]): Map<string, string> {
  const counts = new Map<string, number>();
  for (const { name } of people) counts.set(name, (counts.get(name) ?? 0) + 1);
  const seen = new Map<string, number>();
  return new Map(people.map(({ id, name }) => {
    const index = (seen.get(name) ?? 0) + 1;
    seen.set(name, index);
    return [id, counts.get(name) === 1 ? name : `${name} (${index})`];
  }));
}

export function getWriteError(result: Exclude<ChristmasWriteResult, "saved">): string {
  if (result === "changed") return "Les données de Noël ont changé. Actualise les données avant de réessayer.";
  if (result === "invalid") return "Vérifie les montants et les informations saisis.";
  return "Le navigateur n’a pas pu enregistrer cette modification. Réessaie après avoir vérifié l’espace disponible.";
}

export function downloadChristmasEditions(editions: ChristmasEdition[]) {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  downloadTextFile(serializeChristmasBackup(editions), "application/json;charset=utf-8",
    `cadeaux-noel-${now.getFullYear()}-${month}-${day}.json`);
}
