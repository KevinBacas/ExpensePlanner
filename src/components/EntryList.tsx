"use client";

import { useRef, useState } from "react";
import { BudgetIcon } from "./BudgetIcon";
import { EntryDialog } from "./EntryDialog";
import { FREQUENCY_LABELS, TYPE_PLURAL_LABELS } from "@/lib/constants";
import { formatCurrency, monthlyAverageAmount } from "@/lib/format";
import type { Entry, EntryInput, EntryType } from "@/lib/types";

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

export function EntryList({ entries, onAdd, onUpdate, onRemove }: EntryListProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [active, setActive] = useState<Entry | "new" | null>(null);
  const [status, setStatus] = useState("");
  const addButton = useRef<HTMLButtonElement>(null);
  const visible = entries.filter((entry) => filter === "all" || entry.type === filter);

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
    return true;
  }

  return (
    <section aria-labelledby="entry-heading">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="entry-heading" className="text-2xl font-semibold tracking-[-0.04em]">Entrées du budget</h2>
        <button
          ref={addButton}
          type="button"
          onClick={() => setActive("new")}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-budget-accent px-4 text-sm font-semibold text-budget-on-accent hover:bg-budget-accent-hover"
        >
          <BudgetIcon name="plus" className="size-4" />
          Ajouter une entrée
        </button>
      </div>

      <div className="overflow-hidden rounded-[1.25rem] border border-budget-line bg-budget-surface">
        <div role="group" aria-label="Filtrer les entrées" className="flex flex-wrap gap-1 border-b border-budget-line px-2 py-2 sm:gap-2 sm:px-5">
          {FILTERS.map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={filter === type}
              onClick={() => setFilter(type)}
              className="min-h-10 grow rounded-lg px-2 text-xs font-medium sm:grow-0 sm:text-sm text-budget-muted hover:bg-budget-subtle hover:text-budget-ink aria-pressed:bg-budget-subtle aria-pressed:font-semibold aria-pressed:text-budget-ink sm:px-3"
            >
              {type === "all" ? "Toutes" : TYPE_PLURAL_LABELS[type]}
            </button>
          ))}
        </div>

        {visible.length > 0 ? (
          <ul className="divide-y divide-budget-line">
            {visible.map((entry) => {
              const { icon, sign } = ENTRY_STYLES[entry.type];
              const name = entry.label || entry.category;
              const monthly = entry.frequency === "monthly";
              return (
                <li key={entry.id} className="[content-visibility:auto] [contain-intrinsic-block-size:auto_76px]">
                  <button
                    type="button"
                    onClick={() => setActive(entry)}
                    className="grid min-h-18 w-full grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2 px-3 py-3 text-left hover:bg-budget-subtle focus-visible:-outline-offset-2 sm:grid-cols-[auto_minmax(0,1.3fr)_minmax(0,1fr)_auto] sm:gap-4 sm:px-5"
                  >
                    <span className={`grid size-9 place-items-center rounded-xl sm:size-10 ${icon}`}>
                      <BudgetIcon name={entry.type} className="size-4 sm:size-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="line-clamp-2 wrap-anywhere text-sm font-semibold sm:text-base">
                        <span className="sr-only">Modifier </span>{name}
                      </span>
                      <span className="mt-0.5 line-clamp-2 wrap-anywhere text-xs text-budget-muted">
                        {entry.label && entry.label !== entry.category ? entry.category : TYPE_PLURAL_LABELS[entry.type]}
                      </span>
                    </span>
                    <span className="min-w-0 text-right">
                      <span className="block wrap-anywhere text-sm font-semibold tabular-nums sm:text-base">
                        {sign}&nbsp;{formatCurrency(entry.amount)}
                      </span>
                      <span className="mt-0.5 block wrap-anywhere text-xs text-budget-muted">
                        {monthly ? "Par mois" : `${FREQUENCY_LABELS[entry.frequency]} · ${formatCurrency(monthlyAverageAmount(entry))}/mois en moyenne`}
                      </span>
                    </span>
                    <BudgetIcon name="edit" className="size-4 text-budget-muted" />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="px-5 py-10 text-center sm:py-12">
            <span className="mx-auto mb-3 grid size-11 place-items-center rounded-xl bg-budget-subtle text-budget-accent">
              <BudgetIcon name="list" className="size-5" />
            </span>
            <p className="font-semibold">{entries.length ? "Aucune entrée de ce type" : "Ton budget est vide"}</p>
            <p className="mt-1 text-sm text-budget-muted">
              {entries.length ? "Choisis un autre filtre ou ajoute une entrée." : "Ajoute un revenu, une dépense ou une épargne pour commencer."}
            </p>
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
