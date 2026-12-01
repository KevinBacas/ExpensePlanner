"use client";

import { useRef, useState } from "react";
import { BudgetIcon } from "./BudgetIcon";
import { EntryDialog } from "./EntryDialog";
import { TYPE_LABELS, TYPE_PLURAL_LABELS } from "@/lib/constants";
import { formatCurrency, monthlyAverageAmount } from "@/lib/format";
import type { Entry, EntryInput, EntryType, Frequency } from "@/lib/types";

interface EntryListProps {
  entries: Entry[];
  onAdd: (data: EntryInput) => void;
  onUpdate: (id: string, data: EntryInput) => void;
  onRemove: (id: string) => void;
}

type Filter = "all" | EntryType;

const FILTERS: Filter[] = ["all", "income", "expense", "saving"];

const ENTRY_STYLES: Record<EntryType, { icon: string; sign: string }> = {
  income: { icon: "bg-[#e2f4eb] text-[#21624a]", sign: "+" },
  expense: { icon: "bg-[#faebe4] text-[#8a4931]", sign: "−" },
  saving: { icon: "bg-[#f0eafa] text-[#624b8c]", sign: "−" },
};

const ORIGINAL_AMOUNT_PERIOD: Record<Exclude<Frequency, "monthly">, string> = {
  annual: "par an",
  "one-time": "en une fois",
};

export function EntryList({ entries, onAdd, onUpdate, onRemove }: EntryListProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [active, setActive] = useState<Entry | "new" | null>(null);
  const [status, setStatus] = useState("");
  const addButton = useRef<HTMLButtonElement>(null);
  const visible = entries.filter((entry) => filter === "all" || entry.type === filter);
  const hasEntries = entries.length > 0;

  function saveEntry(data: EntryInput) {
    if (active === "new") {
      onAdd(data);
      setStatus("Entrée ajoutée.");
    } else if (active) {
      onUpdate(active.id, data);
      setStatus("Entrée modifiée.");
    }
    if (filter !== "all" && filter !== data.type) {
      setFilter(data.type);
      return false;
    }
    // Saving the first entry moves the add button to the section header.
    return hasEntries;
  }

  const addEntryButton = (
    <button
      ref={addButton}
      type="button"
      onClick={() => setActive("new")}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-budget-accent px-4 text-sm font-semibold text-budget-on-accent hover:bg-budget-accent-hover"
    >
      <BudgetIcon name="plus" className="size-4" />
      Ajouter une entrée
    </button>
  );

  return (
    <section aria-labelledby="entry-heading">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="entry-heading" className="text-2xl font-semibold tracking-[-0.04em]">Entrées du budget</h2>
        {hasEntries && addEntryButton}
      </div>

      <div className="overflow-hidden rounded-[1.25rem] border border-budget-line bg-budget-surface">
        {hasEntries && (
          <div role="group" aria-label="Filtrer les entrées" className="flex gap-0.5 overflow-x-auto border-b border-budget-line p-2 sm:gap-2 sm:px-5">
            {FILTERS.map((type) => (
              <button
                key={type}
                type="button"
                aria-pressed={filter === type}
                onClick={() => setFilter(type)}
                className="min-h-11 flex-1 rounded-lg px-2 text-xs font-medium whitespace-nowrap text-budget-muted hover:bg-budget-subtle hover:text-budget-ink focus-visible:-outline-offset-2 aria-pressed:bg-budget-subtle aria-pressed:font-semibold aria-pressed:text-budget-ink sm:flex-none sm:px-3 sm:text-sm"
              >
                {type === "all" ? "Toutes" : TYPE_PLURAL_LABELS[type]}
              </button>
            ))}
          </div>
        )}

        {visible.length > 0 ? (
          <ul className="divide-y divide-budget-line">
            {visible.map((entry) => {
              const { icon, sign } = ENTRY_STYLES[entry.type];
              const name = entry.label || entry.category;
              const hasSeparateCategory = entry.label && entry.label !== entry.category;
              return (
                <li key={entry.id} className="[content-visibility:auto] [contain-intrinsic-block-size:auto_68px]">
                  <button
                    type="button"
                    onClick={() => setActive(entry)}
                    className="grid min-h-17 w-full grid-cols-[minmax(0,1fr)_fit-content(55%)] items-center gap-2 px-3 py-2.5 text-left hover:bg-budget-subtle focus-visible:-outline-offset-2 sm:gap-4 sm:px-5"
                  >
                    <span className="flex min-w-0 items-center gap-2 sm:gap-4">
                      <span className={`grid size-8 shrink-0 place-items-center rounded-lg sm:size-10 sm:rounded-xl ${icon}`}>
                        <BudgetIcon name={entry.type} className="size-4 sm:size-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="line-clamp-2 wrap-anywhere text-sm font-semibold sm:text-base">
                          <span className="sr-only">Modifier </span>{name}
                        </span>
                        <span className="mt-0.5 line-clamp-2 wrap-anywhere text-xs text-budget-muted">
                          {hasSeparateCategory && <span className="sr-only">{TYPE_LABELS[entry.type]}, </span>}
                          {hasSeparateCategory ? entry.category : TYPE_LABELS[entry.type]}
                        </span>
                      </span>
                    </span>
                    <span className="flex min-w-0 items-center justify-end gap-1.5 sm:gap-4">
                      <span className="min-w-0 text-right tabular-nums">
                        <span className="block text-sm font-semibold sm:text-base">
                          <span className="inline-block max-w-full wrap-anywhere">{sign}&nbsp;{formatCurrency(monthlyAverageAmount(entry))}</span>{" "}
                          <span aria-hidden="true" className="inline-block text-xs font-normal text-budget-muted">/ mois</span>
                          <span className="sr-only">{entry.frequency === "monthly" ? "par mois" : "par mois en moyenne"}</span>
                        </span>
                        {entry.frequency !== "monthly" && (
                          <span className="mt-0.5 block text-xs text-budget-muted">
                            <span className="inline-block max-w-full wrap-anywhere">{formatCurrency(entry.amount)}</span>{" "}
                            <span className="inline-block">{ORIGINAL_AMOUNT_PERIOD[entry.frequency]}</span>
                          </span>
                        )}
                      </span>
                      <BudgetIcon name="edit" className="size-3.5 shrink-0 text-budget-muted sm:size-4" />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : hasEntries ? (
          <p className="px-5 py-9 text-center text-sm text-budget-muted">Aucune entrée de ce type.</p>
        ) : (
          <div className="px-5 py-9 text-center sm:py-11">
            <p className="font-semibold">Ton budget est vide</p>
            <p className="mt-1 mb-4 text-sm text-budget-muted">Commence par un revenu, une dépense ou une épargne.</p>
            {addEntryButton}
          </div>
        )}
      </div>

      <p role="status" className="sr-only">{status}</p>
      {active !== null && (
        <EntryDialog
          entry={active === "new" ? undefined : active}
          initialType={filter === "all" ? "expense" : filter}
          onSave={saveEntry}
          onRemove={() => {
            if (active === "new") return;
            onRemove(active.id);
            if (entries.length === 1) setFilter("all");
            setStatus("Entrée supprimée.");
          }}
          onClose={(restoreAddFocus) => {
            setActive(null);
            if (restoreAddFocus) addButton.current?.focus();
          }}
        />
      )}
    </section>
  );
}
