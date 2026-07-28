"use client";

import { useMemo, useState } from "react";
import {
  DEFAULT_CATEGORIES,
  FREQUENCY_HINTS,
  FREQUENCY_LABELS,
  TYPE_LABELS,
} from "@/lib/constants";
import type { Entry, EntryType, Frequency } from "@/lib/types";
import type { NewEntry } from "@/hooks/useEntries";

interface EntryFormProps {
  entry?: Entry;
  initialType?: EntryType;
  onCancel?: () => void;
  onSubmit: (data: NewEntry) => void;
}

const TYPE_ORDER: readonly EntryType[] = ["income", "expense", "saving"];
const FREQUENCY_ORDER: Frequency[] = ["monthly", "annual", "one-time"];

const CUSTOM_CATEGORY = "__custom__";

const ADD_TITLES: Record<EntryType, string> = {
  income: "Ajouter un revenu",
  expense: "Ajouter une dépense",
  saving: "Ajouter une épargne",
};

const inputClass =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-slate-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100";

export function EntryForm({
  entry,
  initialType,
  onCancel,
  onSubmit,
}: EntryFormProps) {
  const entryType = initialType ?? entry?.type ?? "expense";
  const entryCategory = entry?.category ?? DEFAULT_CATEGORIES[entryType][0];
  const hasDefaultCategory = DEFAULT_CATEGORIES[entryType].includes(entryCategory);
  const [type, setType] = useState<EntryType>(entryType);
  const [category, setCategory] = useState(
    hasDefaultCategory ? entryCategory : CUSTOM_CATEGORY,
  );
  const [customCategory, setCustomCategory] = useState(
    hasDefaultCategory ? "" : entryCategory,
  );
  const [label, setLabel] = useState(entry?.label ?? "");
  const [amount, setAmount] = useState(entry ? String(entry.amount) : "");
  const [frequency, setFrequency] = useState<Frequency>(
    entry?.frequency ?? "monthly",
  );
  const [error, setError] = useState<string | null>(null);

  const categories = useMemo(() => DEFAULT_CATEGORIES[type], [type]);

  function handleTypeChange(next: EntryType) {
    setType(next);
    setCategory(DEFAULT_CATEGORIES[next][0]);
    setCustomCategory("");
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsedAmount = Number(amount.replace(",", "."));
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Saisis un montant valide (supérieur à 0).");
      return;
    }
    const finalCategory =
      category === CUSTOM_CATEGORY ? customCategory.trim() : category;
    if (!finalCategory) {
      setError("Indique une catégorie.");
      return;
    }

    onSubmit({
      type,
      category: finalCategory,
      label: label.trim(),
      amount: Math.round(parsedAmount * 100) / 100,
      frequency,
    });

    if (!entry) {
      setLabel("");
      setAmount("");
      setError(null);
      if (category === CUSTOM_CATEGORY) {
        setCustomCategory("");
      }
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
        {entry ? "Modifier l’entrée" : ADD_TITLES[type]}
      </h2>

      {!initialType && (
        <div className="mb-4 inline-flex rounded-lg border border-slate-200 p-1 dark:border-slate-700">
          {TYPE_ORDER.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => handleTypeChange(t)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                type === t
                  ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              {TYPE_LABELS[t]}
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Catégorie
          </span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={inputClass}
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
            <option value={CUSTOM_CATEGORY}>+ Autre catégorie…</option>
          </select>
        </label>

        {category === CUSTOM_CATEGORY && (
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
              Nouvelle catégorie
            </span>
            <input
              type="text"
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value)}
              placeholder="Ex : Cadeaux"
              className={inputClass}
            />
          </label>
        )}

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Libellé (optionnel)
          </span>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Ex : Loyer appartement"
            className={inputClass}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Montant (€)
          </span>
          <input
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0,00"
            className={inputClass}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Fréquence
          </span>
          <select
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as Frequency)}
            className={inputClass}
          >
            {FREQUENCY_ORDER.map((f) => (
              <option key={f} value={f}>
                {FREQUENCY_LABELS[f]}
              </option>
            ))}
          </select>
          <span className="text-xs text-slate-400 dark:text-slate-500">
            {FREQUENCY_HINTS[frequency]}
          </span>
        </label>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg px-4 py-2.5 font-semibold text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Annuler
          </button>
        )}
        <button
          type="submit"
          className="rounded-lg bg-slate-900 px-4 py-2.5 font-semibold text-white transition hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
        >
          {entry ? "Enregistrer" : "Ajouter"}
        </button>
      </div>
    </form>
  );
}
