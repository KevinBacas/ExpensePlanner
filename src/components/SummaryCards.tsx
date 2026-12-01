import { BudgetIcon } from "@/components/BudgetIcon";
import { TYPE_PLURAL_LABELS } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import type { EntryType, Summary } from "@/lib/types";

interface SummaryCardsProps {
  summary: Summary;
  isMonthly: boolean;
}

const METRICS: { type: EntryType; color: string }[] = [
  { type: "income", color: "bg-[#a8e3cc] text-[#1d5140]" },
  { type: "expense", color: "bg-[#f5bb9e] text-[#713b28]" },
  { type: "saving", color: "bg-[#dcd0fa] text-[#514177]" },
];

export function SummaryCards({ summary, isMonthly }: SummaryCardsProps) {
  const distribution = [
    { amount: summary.expense, color: "bg-[#f5bb9e]" },
    { amount: summary.saving, color: "bg-[#dcd0fa]" },
    { amount: Math.max(summary.remaining, 0), color: "bg-[#a8e3cc]" },
  ];
  const distributionTotal = Math.max(summary.income, summary.expense + summary.saving);

  return (
    <section aria-labelledby="summary-heading" className="overflow-hidden rounded-[1.65rem] bg-[#193832] text-white">
      <div className="grid gap-7 px-4 py-7 sm:px-8 sm:py-9 lg:grid-cols-[1fr_1.35fr] lg:items-center lg:gap-10">
        <div className="min-w-0">
          <h2 id="summary-heading" className="text-sm font-medium text-[#c9e6da]">
            {isMonthly ? "Reste disponible par mois" : "Reste disponible sur l’année"}
          </h2>
          <p className={`mt-2 wrap-anywhere text-[clamp(2rem,7vw,3.8rem)] leading-[1.08] font-semibold tracking-[-0.07em] tabular-nums ${summary.remaining < 0 ? "text-[#ffcdc0]" : ""}`}>
            {formatCurrency(summary.remaining)}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-x-2 gap-y-4 sm:gap-x-5">
          {METRICS.map(({ type, color }) => (
            <div key={type} className="min-w-0">
              <span className={`mb-2 grid size-8 place-items-center rounded-full ${color}`}>
                <BudgetIcon name={type} className="size-4" />
              </span>
              <p className="text-xs font-medium text-[#c9e6da] sm:text-sm">{TYPE_PLURAL_LABELS[type]}</p>
              <p className="mt-1 wrap-anywhere text-sm font-semibold tracking-tight tabular-nums sm:text-xl">
                {formatCurrency(summary[type])}
              </p>
            </div>
          ))}
          <div aria-hidden="true" className="col-span-3 flex h-1.5 overflow-hidden rounded-full bg-[#406058]">
            {distributionTotal > 0 && distribution.map(({ amount, color }) => (
              <span key={color} className={color} style={{ width: `${(amount / distributionTotal) * 100}%` }} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
