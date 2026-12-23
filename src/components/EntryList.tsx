"use client";

import { BudgetIcon } from "./BudgetIcon";
import { TYPE_LABELS, TYPE_PLURAL_LABELS } from "@/lib/constants";
import { formatCurrency, monthlyAverageAmount } from "@/lib/format";
import type { Entry, EntryType, Frequency } from "@/lib/types";

export type EntryFilter = "all" | EntryType;
export type CategorySelection = { type: EntryType; category: string };

interface EntryListProps {
  filter: EntryFilter;
  onFilter: (filter: EntryFilter) => void;
  category: CategorySelection | null;
  onClearCategory: () => void;
  entries: Entry[];
  canWrite: boolean;
  onEdit: (entry: Entry) => void;
}

const FILTERS: EntryFilter[] = ["all", "income", "expense", "saving"];

const ENTRY_STYLES: Record<EntryType, { icon: string; sign: string }> = {
  income: { icon: "bg-budget-positive text-budget-income", sign: "+" },
  expense: { icon: "bg-budget-expense-tint text-budget-expense", sign: "−" },
  saving: { icon: "bg-budget-saving-tint text-budget-saving", sign: "−" },
};

const ORIGINAL_AMOUNT_PERIOD: Record<Exclude<Frequency, "monthly">, string> = {
  annual: "par an",
  "one-time": "en une fois",
};

export function EntryList({ entries, canWrite, filter, onFilter, category, onClearCategory, onEdit }: EntryListProps) {
  const effectiveFilter = category?.type ?? filter;
  const visible = entries.filter((entry) => (effectiveFilter === "all" || entry.type === effectiveFilter) &&
    (!category || entry.category === category.category));

  return (
    <section aria-labelledby="entry-heading">
      <h2 id="entry-heading" tabIndex={-1} className="mb-4 text-2xl font-semibold tracking-[-0.04em]">Entrées du budget</h2>
      <div className="overflow-hidden rounded-[1.25rem] border border-budget-line bg-budget-surface">
        {category && <div className="flex flex-wrap items-center justify-between gap-2 border-b border-budget-line p-3">
          <p className="wrap-anywhere text-sm font-semibold">Catégorie · {category.category}</p>
          <button type="button" onClick={onClearCategory} className="min-h-11 rounded-lg px-3 text-sm text-budget-accent hover:bg-budget-subtle">Toutes les catégories</button>
        </div>}
        {!category && (
          <div role="group" aria-label="Filtrer les entrées" className="flex flex-wrap gap-0.5 border-b border-budget-line p-2 sm:gap-2 sm:px-5">
            {FILTERS.map((type) => (
              <button
                key={type}
                type="button"
                aria-pressed={filter === type}
                onClick={() => onFilter(type)}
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
                    id={`budget-entry-${entry.id}`}
                    type="button"
                    disabled={!canWrite}
                    onClick={() => onEdit(entry)}
                    className="grid min-h-17 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 px-3 py-2.5 text-left hover:bg-budget-subtle focus-visible:-outline-offset-2 min-[28rem]:grid-cols-[auto_minmax(0,1fr)_fit-content(45%)_auto] sm:gap-x-4 sm:px-5"
                  >
                    <span className={`col-start-1 row-span-2 row-start-1 grid size-8 place-items-center self-start rounded-lg min-[28rem]:row-span-1 min-[28rem]:self-center sm:size-10 sm:rounded-xl ${icon}`}>
                      <BudgetIcon name={entry.type} className="size-4 sm:size-5" />
                    </span>
                    <span className="col-start-2 row-start-1 min-w-0">
                      <span className="block wrap-anywhere text-sm font-semibold sm:text-base">
                        <span className="sr-only">Modifier </span>{name}
                      </span>
                      <span className="mt-0.5 block wrap-anywhere text-xs text-budget-muted">
                        {hasSeparateCategory && <span className="sr-only">{TYPE_LABELS[entry.type]}, </span>}
                        {hasSeparateCategory ? entry.category : TYPE_LABELS[entry.type]}
                      </span>
                    </span>
                    <span className="col-start-2 row-start-2 min-w-0 tabular-nums min-[28rem]:col-start-3 min-[28rem]:row-start-1 min-[28rem]:text-right">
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
                    <BudgetIcon name="edit" className="col-start-3 row-span-2 row-start-1 size-3.5 text-budget-muted min-[28rem]:col-start-4 min-[28rem]:row-span-1 sm:size-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="px-5 py-9 text-center text-sm text-budget-muted">Aucune entrée de ce type.</p>
        )}
      </div>
    </section>
  );
}
