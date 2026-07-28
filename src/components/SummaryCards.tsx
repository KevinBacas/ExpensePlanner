"use client";

import { formatCurrency } from "@/lib/format";
import type { Summary } from "@/lib/types";

interface SummaryCardsProps {
  summary: Summary;
  remainingLabel: string;
}

export function SummaryCards({ summary, remainingLabel }: SummaryCardsProps) {
  const remainingPositive = summary.remaining >= 0;

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <Card
        label="Revenus"
        value={summary.income}
        accent="text-emerald-600 dark:text-emerald-400"
      />
      <Card
        label="Dépenses"
        value={summary.expense}
        accent="text-rose-600 dark:text-rose-400"
      />
      <Card
        label="Mis de côté"
        value={summary.saving}
        accent="text-sky-600 dark:text-sky-400"
      />
      <div
        className={`rounded-xl border p-4 shadow-sm ${
          remainingPositive
            ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-950/30"
            : "border-rose-200 bg-rose-50 dark:border-rose-900/50 dark:bg-rose-950/30"
        }`}
      >
        <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
          {remainingLabel}
        </div>
        <div
          className={`mt-1 text-2xl font-bold ${
            remainingPositive
              ? "text-emerald-700 dark:text-emerald-300"
              : "text-rose-700 dark:text-rose-300"
          }`}
        >
          {formatCurrency(summary.remaining)}
        </div>
      </div>
    </div>
  );
}

function Card({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
        {label}
      </div>
      <div className={`mt-1 text-2xl font-bold ${accent}`}>
        {formatCurrency(value)}
      </div>
    </div>
  );
}
