"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import {
  DEFAULT_CATEGORIES,
  FREQUENCY_LABELS,
  TYPE_LABELS,
} from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import { monthlyAverageAmount, parseBudgetAmount } from "@/lib/budget-entry";
import type { Entry, EntryInput, EntryType, Frequency } from "@/lib/types";

interface EntryFormProps {
  entry?: Entry;
  entries: Entry[];
  initialType: EntryType;
  onCancel: () => void;
  onSubmit: (data: EntryInput) => void;
  onRequestRemove?: () => void;
  busy: boolean;
  canWrite: boolean;
  onDirtyChange: (dirty: boolean) => void;
}

type CategoryDraft = { category: string | null; customCategory: string };

const TYPE_ORDER: EntryType[] = ["income", "expense", "saving"];
const FREQUENCY_ORDER: Frequency[] = ["monthly", "annual", "one-time"];
const CUSTOM_CATEGORY = "__custom__";
const fieldClass = "min-h-11 w-full rounded-lg border border-budget-control bg-budget-surface px-3 text-base font-normal text-budget-ink placeholder:text-budget-muted aria-invalid:border-budget-danger";

export function EntryForm({ entry, entries, initialType, onCancel, onSubmit, onRequestRemove, busy, canWrite, onDirtyChange }: EntryFormProps) {
  const entryType = entry?.type ?? initialType;
  const entryCategory = entry?.category ?? DEFAULT_CATEGORIES[entryType][0];
  const [type, setType] = useState(entryType);
  const [categoryDrafts, setCategoryDrafts] = useState<Partial<Record<EntryType, CategoryDraft>>>({});
  function initialCategory(forType: EntryType) {
    return forType === entryType ? entryCategory : DEFAULT_CATEGORIES[forType][0];
  }
  const { category, customCategory } = categoryDrafts[type] ?? {
    category: initialCategory(type), customCategory: "",
  };
  const originalAmount = entry ? String(entry.amount).replace(".", ",") : "";
  const [amount, setAmount] = useState(originalAmount);
  const [label, setLabel] = useState(entry?.label ?? "");
  const [frequency, setFrequency] = useState<Frequency>(entry?.frequency ?? "monthly");
  const [error, setError] = useState<"amount" | "category" | null>(null);
  const amountInput = useRef<HTMLInputElement>(null);
  const categoryInput = useRef<HTMLInputElement>(null);
  const formId = useId();
  const errorId = `${formId}-error`;
  const frequencyHintId = `${formId}-frequency-hint`;
  const parsed = parseBudgetAmount(amount);
  const showMonthlyAverage = frequency !== "monthly";
  const categories = [...new Set([
    ...DEFAULT_CATEGORIES[type],
    ...entries.filter(item => item.type === type).map(item => item.category),
    // Keep an open draft selectable even if another tab removes its category.
    ...(category !== null ? [category] : []),
  ])];
  let customOption = CUSTOM_CATEGORY;
  while (categories.includes(customOption)) customOption += "_";
  const normalizedCategory = (value: string) => value.trim().replace(/\s+/g, " ").toLocaleLowerCase("fr");
  const existingCategory = category === null
    ? categories.find((item) => normalizedCategory(item) === normalizedCategory(customCategory))
    : undefined;
  const keepsOriginalAmount = !!entry && amount === originalAmount;
  const retainedAmount = keepsOriginalAmount ? entry.amount : parsed?.amount;
  const validAmount = retainedAmount !== undefined;
  const dirty = type !== entryType ||
    Object.keys(categoryDrafts).length > 0 ||
    amount !== originalAmount ||
    frequency !== (entry?.frequency ?? "monthly") || label !== (entry?.label ?? "");
  useLayoutEffect(() => { onDirtyChange(dirty); }, [dirty, onDirtyChange]);

  function handleTypeChange(next: EntryType) {
    if (next === type) return;
    setType(next);
    if (error === "category") setError(null);
  }

  function changeCategory(draft: CategoryDraft) {
    setCategoryDrafts((previous) => {
      const next = { ...previous };
      if (draft.category === initialCategory(type) && !draft.customCategory.trim()) delete next[type];
      else next[type] = draft;
      return next;
    });
    if (error === "category") setError(null);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !canWrite) return;
    if (!validAmount) {
      setError("amount");
      amountInput.current?.focus();
      return;
    }

    const finalCategory = category === null ? existingCategory ?? customCategory.trim() : category;
    if (!finalCategory) {
      setError("category");
      categoryInput.current?.focus();
      return;
    }

    onSubmit({ type, category: finalCategory, amount: retainedAmount, frequency, label: label.trim() });
  }

  return (
    <form onSubmit={handleSubmit} autoComplete="off" aria-busy={busy}>
      <fieldset disabled={busy} className="contents">
      <fieldset className="mb-5">
        <legend className="mb-2 text-sm font-semibold">Type d’entrée</legend>
        <div className="@container">
        <div className="grid grid-cols-1 gap-1 rounded-xl border border-budget-line bg-budget-subtle p-1 @min-[16.5em]:grid-cols-3">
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
            aria-describedby={error === "amount" ? errorId : validAmount ? `${formId}-retained` : undefined}
            className={fieldClass}
          />
          {validAmount && <p id={`${formId}-retained`} className="wrap-anywhere text-budget-muted">
            {keepsOriginalAmount && parsed?.rounded
              ? `Montant conservé de ${originalAmount} €, calculé à ${formatCurrency(parsed.amount)} par occurrence.`
              : `Montant ${parsed?.rounded ? "arrondi" : "retenu"} de ${formatCurrency(retainedAmount)}`}
          </p>}
          {error === "amount" && <span id={errorId} role="alert" className="block text-budget-danger">Saisis un montant valide d’au moins 0,01 €, par exemple 12,50.</span>}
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
              ? <>Dans le mois type, cela représente <strong className="font-semibold text-budget-ink">{formatCurrency(monthlyAverageAmount({ amount: retainedAmount, frequency }))} par mois</strong>.</>
              : "Le montant sera réparti sur 12 mois dans le mois type."}
          </p>
        )}

        <div className="min-w-0 space-y-1.5 text-sm font-medium sm:col-span-2">
          <label htmlFor={`${formId}-category`} className="block">Catégorie</label>
          <select
            id={`${formId}-category`}
            name="category"
            value={category ?? customOption}
            onChange={(event) => {
              const value = event.target.value;
              changeCategory({ category: value === customOption ? null : value, customCategory });
            }}
            className={fieldClass}
          >
            {categories.map((option) => <option key={option} value={option}>{option}</option>)}
            <option value={customOption}>Créer une catégorie…</option>
          </select>
        </div>

        {category === null && (
          <div className="min-w-0 space-y-1.5 text-sm font-medium sm:col-span-2">
            <label htmlFor={`${formId}-custom-category`} className="block">Nouvelle catégorie</label>
            <input
              id={`${formId}-custom-category`}
              ref={categoryInput}
              name="custom-category"
              type="text"
              value={customCategory}
              onChange={(event) => changeCategory({ category: null, customCategory: event.target.value })}
              placeholder="Exemple : Cadeaux…"
              aria-invalid={error === "category"}
              aria-describedby={error === "category" ? errorId : undefined}
              className={fieldClass}
            />
            {existingCategory && <p className="wrap-anywhere text-budget-muted">La catégorie « {existingCategory} » sera réutilisée.</p>}
            {error === "category" && <span id={errorId} role="alert" className="block text-budget-danger">Indique le nom de la catégorie.</span>}
          </div>
        )}

        <div className="min-w-0 space-y-1.5 text-sm font-medium sm:col-span-2">
          <label htmlFor={`${formId}-label`} className="block">Libellé <span className="font-normal text-budget-muted">(facultatif)</span></label>
          <input id={`${formId}-label`} name="label" type="text" value={label} onChange={(event) => setLabel(event.target.value)} className={fieldClass} />
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-budget-line pt-4">
        {onRequestRemove && (
          <button type="button" onClick={onRequestRemove} className="min-h-11 rounded-lg px-2 text-sm font-medium text-budget-danger hover:bg-budget-alert">
            Supprimer
          </button>
        )}
        <div className="ml-auto flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onCancel} className="min-h-11 rounded-lg px-3 text-sm font-semibold text-budget-muted hover:bg-budget-subtle hover:text-budget-ink">
            Annuler
          </button>
          <button type="submit" disabled={busy || !canWrite} className="min-h-11 rounded-lg bg-budget-accent px-4 text-sm font-semibold text-budget-on-accent hover:bg-budget-accent-hover disabled:opacity-50">
            {busy ? "Enregistrement…" : entry ? "Enregistrer" : "Ajouter"}
          </button>
        </div>
      </div>
      </fieldset>
    </form>
  );
}
