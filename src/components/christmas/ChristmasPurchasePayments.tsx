"use client";

import { useEffect, useId, useRef, useState } from "react";
import { formatGiftMoney, parseEuroCents } from "@/lib/christmas/money";
import type { Participation } from "@/lib/christmas/types";
import { field, fieldLabel } from "./ui";

interface ChristmasPurchasePaymentsProps {
  options: { value: string; label: string }[];
  payments: Participation[];
  errorBuyer: { id: string } | null;
}

interface PaymentDraft {
  checked: boolean;
  amount: string;
}

export function ChristmasPurchasePayments({ options, payments, errorBuyer }: ChristmasPurchasePaymentsProps) {
  const id = useId();
  const inputs = useRef(new Map<string, HTMLInputElement>());
  useEffect(() => {
    if (errorBuyer) inputs.current.get(errorBuyer.id)?.focus();
  }, [errorBuyer]);
  const [drafts, setDrafts] = useState(() => new Map<string, PaymentDraft>(
    payments.map(({ personId, cents }) => [personId, { checked: true, amount: String(cents / 100).replace(".", ",") }]),
  ));

  function update(personId: string, change: Partial<PaymentDraft>) {
    setDrafts((previous) => {
      const current = previous.get(personId) ?? { checked: false, amount: "" };
      return new Map(previous).set(personId, { ...current, ...change });
    });
  }

  const incomplete = [...drafts.values()].some(({ checked, amount }) => checked && !parseEuroCents(amount));
  const total = [...drafts.values()].reduce(
    (sum, { checked, amount }) => sum + (checked ? parseEuroCents(amount) ?? 0 : 0), 0,
  );

  return (
    <fieldset className="min-w-0">
      <legend className={fieldLabel}>Payé par</legend>
      <div className="mt-1 divide-y divide-budget-line overflow-hidden rounded-lg border border-budget-control">
        {options.map(({ value, label }) => {
          const draft = drafts.get(value);
          return (
            <div key={value} className={draft?.checked ? "bg-budget-positive" : undefined}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2.5 text-sm hover:bg-budget-subtle has-checked:font-medium">
                <input
                  type="checkbox"
                  name="buyer"
                  value={value}
                  checked={draft?.checked ?? false}
                  onChange={(event) => update(value, { checked: event.currentTarget.checked })}
                  className="size-4 shrink-0 accent-budget-accent"
                />
                <span className="min-w-0 wrap-anywhere">{label}</span>
              </label>
              {draft?.checked && (
                <label className="ms-10 me-3 mb-3 block max-w-48 text-sm font-medium">
                  Montant payé (€)
                  <input
                    ref={(element) => { if (element) inputs.current.set(value, element); else inputs.current.delete(value); }}
                    className={field}
                    aria-invalid={errorBuyer?.id === value && !parseEuroCents(draft.amount) ? true : undefined}
                    aria-describedby={errorBuyer?.id === value && !parseEuroCents(draft.amount) ? `${id}-payment-error` : undefined}
                    name={`payment:${value}`}
                    aria-label={`Montant payé par ${label} en euros`}
                    inputMode="decimal"
                    value={draft.amount}
                    onChange={(event) => update(value, { amount: event.currentTarget.value })}
                  />
                  {errorBuyer?.id === value && !parseEuroCents(draft.amount) && (
                    <span id={`${id}-payment-error`} role="alert" className="mt-1 block wrap-anywhere text-budget-danger">
                      Saisis un montant supérieur à 0 € avec deux décimales au maximum.
                    </span>
                  )}
                </label>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="text-budget-muted">{incomplete ? "Total incomplet" : "Total de l’achat"}</span>
        <output aria-label="Total de l’achat" className="font-semibold tabular-nums">{formatGiftMoney(total)}</output>
      </div>
    </fieldset>
  );
}
