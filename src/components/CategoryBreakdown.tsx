"use client";

import { formatCurrency } from "@/lib/format";
import { TYPE_PLURAL_LABELS } from "@/lib/constants";
import type { CategoryTotal, EntryType } from "@/lib/types";

interface AnnualCategoryTotals {
  income: CategoryTotal[];
  expense: CategoryTotal[];
  saving: CategoryTotal[];
}

interface CategoryBreakdownProps {
  totals: AnnualCategoryTotals;
}

const SECTION_ORDER: EntryType[] = ["income", "expense", "saving"];

const BAR_COLORS: Record<EntryType, string> = {
  income: "bg-emerald-500 dark:bg-emerald-400",
  expense: "bg-rose-500 dark:bg-rose-400",
  saving: "bg-sky-500 dark:bg-sky-400",
};

const AMOUNT_COLORS: Record<EntryType, string> = {
  income: "text-emerald-600 dark:text-emerald-400",
  expense: "text-rose-600 dark:text-rose-400",
  saving: "text-sky-600 dark:text-sky-400",
};

export function CategoryBreakdown({ totals }: CategoryBreakdownProps) {
  const hasData =
    totals.income.length + totals.expense.length + totals.saving.length > 0;

  if (!hasData) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500 dark:border-slate-700 dark:text-slate-400">
        Ajoute des entrées dans le mois type pour voir la projection annuelle par
        catégorie.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {SECTION_ORDER.map((type) => {
        const items = totals[type];
        if (items.length === 0) return null;
        const sectionTotal = items.reduce((acc, i) => acc + i.amount, 0);

        return (
          <section
            key={type}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="mb-4 flex items-baseline justify-between">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {TYPE_PLURAL_LABELS[type]}
              </h3>
              <span className={`text-sm font-semibold ${AMOUNT_COLORS[type]}`}>
                {formatCurrency(sectionTotal)} / an
              </span>
            </div>
            <ul className="space-y-3">
              {items.map((item) => {
                const percent =
                  sectionTotal > 0
                    ? Math.round((item.amount / sectionTotal) * 100)
                    : 0;
                return (
                  <li key={item.category}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {item.category}
                      </span>
                      <span className="tabular-nums text-slate-500 dark:text-slate-400">
                        {formatCurrency(item.amount)} · {percent}%
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full ${BAR_COLORS[type]}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
