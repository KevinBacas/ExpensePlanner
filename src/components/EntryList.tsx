"use client";

import { Fragment, useState } from "react";
import { annualAmount, formatCurrency, monthlyAverageAmount } from "@/lib/format";
import { FREQUENCY_LABELS, TYPE_PLURAL_LABELS } from "@/lib/constants";
import type { Entry, EntryInput, EntryType } from "@/lib/types";
import { EntryForm } from "./EntryForm";

interface EntryListProps {
  entries: Entry[];
  onAdd: (data: EntryInput) => void;
  onUpdate: (id: string, data: EntryInput) => void;
  onRemove: (id: string) => void;
}

const SECTION_ORDER: EntryType[] = ["income", "expense", "saving"];

const ACCENTS: Record<EntryType, string> = {
  income: "text-emerald-600 dark:text-emerald-400",
  expense: "text-rose-600 dark:text-rose-400",
  saving: "text-sky-600 dark:text-sky-400",
};

const SIGNS: Record<EntryType, string> = {
  income: "+",
  expense: "−",
  saving: "→",
};

export function EntryList({ entries, onAdd, onUpdate, onRemove }: EntryListProps) {
  const [addingType, setAddingType] = useState<EntryType | null>(null);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);

  function handleAdd(type: EntryType, data: EntryInput) {
    onAdd(data);
    setAddingType(null);
  }

  function handleUpdate(id: string, data: EntryInput) {
    onUpdate(id, data);
    setEditingEntryId(null);
  }

  return (
    <div className="space-y-6">
      {SECTION_ORDER.map((type) => {
        const items = entries
          .filter((e) => e.type === type)
          .sort((a, b) => a.createdAt - b.createdAt);
        return (
          <section key={type} aria-labelledby={`${type}-heading`}>
            <h3
              id={`${type}-heading`}
              className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              {TYPE_PLURAL_LABELS[type]}
            </h3>
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {items.map((entry) => {
                const monthly = monthlyAverageAmount(entry);
                const annual = annualAmount(entry);
                const isRecurring = entry.frequency === "monthly";
                return (
                  <Fragment key={entry.id}>
                    <li className="flex items-center gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-medium text-slate-900 dark:text-slate-100">
                            {entry.label || entry.category}
                          </span>
                          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                            {FREQUENCY_LABELS[entry.frequency]}
                          </span>
                        </div>
                        <div className="text-sm text-slate-500 dark:text-slate-400">
                          {entry.category}
                          {!isRecurring && (
                            <> · {formatCurrency(monthly)}/mois lissé</>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className={`font-semibold tabular-nums ${ACCENTS[type]}`}>
                          {SIGNS[type]} {formatCurrency(entry.amount)}
                          {isRecurring && (
                            <span className="text-xs font-normal text-slate-400">
                              {" "}
                              /mois
                            </span>
                          )}
                        </div>
                        <div className="text-xs tabular-nums text-slate-400 dark:text-slate-500">
                          {formatCurrency(annual)}/an
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label={`Modifier ${entry.label || entry.category}`}
                        onClick={() => {
                          setAddingType(null);
                          setEditingEntryId(entry.id);
                        }}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-sky-50 hover:text-sky-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:hover:bg-sky-950/40 dark:hover:text-sky-400"
                      >
                        <span aria-hidden="true">✎</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Supprimer ${entry.label || entry.category}`}
                        onClick={() => onRemove(entry.id)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      >
                        <span aria-hidden="true">✕</span>
                      </button>
                    </li>
                    {editingEntryId === entry.id && (
                      <li className="bg-slate-50 p-4 dark:bg-slate-950/40">
                        <EntryForm
                          entry={entry}
                          onSubmit={(data) => handleUpdate(entry.id, data)}
                          onCancel={() => setEditingEntryId(null)}
                        />
                      </li>
                    )}
                  </Fragment>
                );
              })}
              {items.length === 0 && (
                <li className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
                  Aucune entrée dans cette section.
                </li>
              )}
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setEditingEntryId(null);
                    setAddingType(type);
                  }}
                  className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-slate-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-6 w-6 items-center justify-center rounded-full border border-current text-lg font-normal leading-none"
                  >
                    +
                  </span>
                  Ajouter {TYPE_PLURAL_LABELS[type].toLowerCase().replace(/s$/, "")}
                </button>
              </li>
            </ul>
            {addingType === type && (
              <div className="mt-3">
                <EntryForm
                  key={`add-${type}`}
                  initialType={type}
                  onSubmit={(data) => handleAdd(type, data)}
                  onCancel={() => setAddingType(null)}
                />
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
