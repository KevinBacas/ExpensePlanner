"use client";

import { useState } from "react";
import { formatGiftMoney, parseEuroCents } from "@/lib/christmas/money";
import type { Participation } from "@/lib/christmas/types";
import { field, fieldLabel } from "./ui";

interface ChristmasPurchasePaymentsProps {
  options: { value: string; label: string }[];
  payments: Participation[];
}

interface PaymentDraft {
  checked: boolean;
  amount: string;
}

export function ChristmasPurchasePayments({ options, payments }: ChristmasPurchasePaymentsProps) {
  const [drafts, setDrafts] = useState(() => new Map<string, PaymentDraft>(
    payments.map(({ personId, cents }) => [personId, { checked: true, amount: String(cents / 100).replace(".", ",") }]),
  ));

  function update(personId: string, change: Partial<PaymentDraft>) {
    setDrafts((previous) => {
      const current = previous.get(personId) ?? { checked: false, amount: "" };
      return new Map(previous).set(personId, { ...current, ...change });
    });
  }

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
                    className={field}
                    name={`payment:${value}`}
                    aria-label={`Montant payé par ${label} en euros`}
                    inputMode="decimal"
                    value={draft.amount}
                    onChange={(event) => update(value, { amount: event.currentTarget.value })}
                    required
                  />
                </label>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="text-budget-muted">Total de l’achat</span>
        <output aria-label="Total de l’achat" className="font-semibold tabular-nums">{formatGiftMoney(total)}</output>
      </div>
    </fieldset>
  );
}
