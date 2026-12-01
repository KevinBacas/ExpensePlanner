"use client";

import { useId, useRef, useState } from "react";
import {
  DEFAULT_CATEGORIES,
  FREQUENCY_LABELS,
  TYPE_LABELS,
} from "@/lib/constants";
import { formatCurrency, monthlyAverageAmount } from "@/lib/format";
import type { Entry, EntryInput, EntryType, Frequency } from "@/lib/types";

interface EntryFormProps {
  entry?: Entry;
  initialType: EntryType;
  onCancel: () => void;
  onSubmit: (data: EntryInput) => void;
  onRequestRemove?: () => void;
}

const TYPE_ORDER: EntryType[] = ["income", "expense", "saving"];
const FREQUENCY_ORDER: Frequency[] = ["monthly", "annual", "one-time"];
const CUSTOM_CATEGORY = "__custom__";
const fieldClass = "min-h-11 w-full rounded-lg border border-budget-line bg-budget-surface px-3 text-base font-normal text-budget-ink placeholder:text-budget-muted aria-invalid:border-rose-600";

export function EntryForm({ entry, initialType, onCancel, onSubmit, onRequestRemove }: EntryFormProps) {
  const entryType = entry?.type ?? initialType;
  const entryCategory = entry?.category ?? DEFAULT_CATEGORIES[entryType][0];
  const hasDefaultCategory = DEFAULT_CATEGORIES[entryType].includes(entryCategory);
  const [type, setType] = useState(entryType);
  const [category, setCategory] = useState(hasDefaultCategory ? entryCategory : CUSTOM_CATEGORY);
  const [customCategory, setCustomCategory] = useState(hasDefaultCategory ? "" : entryCategory);
  const [amount, setAmount] = useState(entry ? String(entry.amount).replace(".", ",") : "");
  const [frequency, setFrequency] = useState<Frequency>(entry?.frequency ?? "monthly");
  const [error, setError] = useState<"amount" | "category" | null>(null);
  const amountInput = useRef<HTMLInputElement>(null);
  const categoryInput = useRef<HTMLInputElement>(null);
  const formId = useId();
  const errorId = `${formId}-error`;
  const frequencyHintId = `${formId}-frequency-hint`;
  const parsedAmount = Number(amount.replace(/[\u0020\u00a0\u202f]/g, "").replace(",", "."));
  const roundedAmount = Math.round(parsedAmount * 100) / 100;
  const validAmount = Number.isFinite(roundedAmount) && roundedAmount > 0;
  const showMonthlyAverage = frequency !== "monthly";

  function handleTypeChange(next: EntryType) {
    if (next === type) return;
    setType(next);
    setCategory(DEFAULT_CATEGORIES[next][0]);
    setCustomCategory("");
    if (error === "category") setError(null);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validAmount) {
      setError("amount");
      amountInput.current?.focus();
      return;
    }

    const finalCategory = category === CUSTOM_CATEGORY ? customCategory.trim() : category;
    if (!finalCategory) {
      setError("category");
      categoryInput.current?.focus();
      return;
    }

    const label = String(new FormData(event.currentTarget).get("label") ?? "").trim();
    onSubmit({ type, category: finalCategory, amount: roundedAmount, frequency, label });
  }

  return (
    <form onSubmit={handleSubmit} autoComplete="off">
      <fieldset className="mb-5">
        <legend className="mb-2 text-sm font-semibold">Type d’entrée</legend>
        <div className="grid grid-cols-3 gap-1 rounded-xl border border-budget-line bg-budget-subtle p-1">
          {TYPE_ORDER.map((option) => (
            <label key={option} className="min-w-0 cursor-pointer">
              <input
                type="radio"
                name="type"
                value={option}
                checked={type === option}
                onChange={() => handleTypeChange(option)}
                className="peer sr-only"
              />
              <span className="grid min-h-11 place-items-center rounded-lg px-1 text-sm font-medium text-budget-muted hover:text-budget-ink peer-checked:bg-budget-surface peer-checked:font-semibold peer-checked:text-budget-ink peer-checked:shadow-xs peer-focus-visible:outline-2 peer-focus-visible:outline-budget-accent">
                {TYPE_LABELS[option]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0 space-y-1.5 text-sm font-medium">
          <label htmlFor={`${formId}-amount`} className="block">Montant (€)</label>
          <input
            id={`${formId}-amount`}
            ref={amountInput}
            name="amount"
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={(event) => {
              setAmount(event.target.value);
              if (error === "amount") setError(null);
            }}
            placeholder="0,00"
            aria-invalid={error === "amount"}
            aria-describedby={error === "amount" ? errorId : undefined}
            className={fieldClass}
          />
          {error === "amount" && <span id={errorId} role="alert" className="block text-rose-700 dark:text-rose-300">Saisis un montant d’au moins 0,01 €.</span>}
        </div>

        <div className="min-w-0 space-y-1.5 text-sm font-medium">
          <label htmlFor={`${formId}-frequency`} className="block">Fréquence</label>
          <select
            id={`${formId}-frequency`}
            name="frequency"
            value={frequency}
            aria-describedby={showMonthlyAverage ? frequencyHintId : undefined}
            onChange={(event) => setFrequency(event.target.value as Frequency)}
            className={fieldClass}
          >
            {FREQUENCY_ORDER.map((option) => (
              <option key={option} value={option}>{FREQUENCY_LABELS[option]}</option>
            ))}
          </select>
        </div>

        {showMonthlyAverage && (
          <p id={frequencyHintId} className="wrap-anywhere rounded-lg bg-budget-subtle px-3 py-2 text-sm text-budget-muted sm:col-span-2">
            {validAmount
              ? <>Dans le mois type, cela représente <strong className="font-semibold text-budget-ink">{formatCurrency(monthlyAverageAmount({ amount: roundedAmount, frequency }))} par mois</strong>.</>
              : "Le montant sera réparti sur 12 mois dans le mois type."}
          </p>
        )}

        <div className="min-w-0 space-y-1.5 text-sm font-medium sm:col-span-2">
          <label htmlFor={`${formId}-category`} className="block">Catégorie</label>
          <select
            id={`${formId}-category`}
            name="category"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              if (error === "category") setError(null);
            }}
            className={fieldClass}
          >
            {DEFAULT_CATEGORIES[type].map((option) => <option key={option}>{option}</option>)}
            <option value={CUSTOM_CATEGORY}>Créer une catégorie…</option>
          </select>
        </div>

        {category === CUSTOM_CATEGORY && (
          <div className="min-w-0 space-y-1.5 text-sm font-medium sm:col-span-2">
            <label htmlFor={`${formId}-custom-category`} className="block">Nouvelle catégorie</label>
            <input
              id={`${formId}-custom-category`}
              ref={categoryInput}
              name="custom-category"
              type="text"
              value={customCategory}
              onChange={(event) => {
                setCustomCategory(event.target.value);
                if (error === "category") setError(null);
              }}
              placeholder="Exemple : Cadeaux…"
              aria-invalid={error === "category"}
              aria-describedby={error === "category" ? errorId : undefined}
              className={fieldClass}
            />
            {error === "category" && <span id={errorId} role="alert" className="block text-rose-700 dark:text-rose-300">Indique le nom de la catégorie.</span>}
          </div>
        )}

        <div className="min-w-0 space-y-1.5 text-sm font-medium sm:col-span-2">
          <label htmlFor={`${formId}-label`} className="block">Libellé <span className="font-normal text-budget-muted">(facultatif)</span></label>
          <input id={`${formId}-label`} name="label" type="text" defaultValue={entry?.label} className={fieldClass} />
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-budget-line pt-4">
        {onRequestRemove && (
          <button type="button" onClick={onRequestRemove} className="min-h-11 rounded-lg px-2 text-sm font-medium text-rose-700 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950">
            Supprimer
          </button>
        )}
        <div className="ml-auto flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onCancel} className="min-h-11 rounded-lg px-3 text-sm font-semibold text-budget-muted hover:bg-budget-subtle hover:text-budget-ink">
            Annuler
          </button>
          <button type="submit" className="min-h-11 rounded-lg bg-budget-accent px-4 text-sm font-semibold text-budget-on-accent hover:bg-budget-accent-hover">
            {entry ? "Enregistrer" : "Ajouter"}
          </button>
        </div>
      </div>
    </form>
  );
}
