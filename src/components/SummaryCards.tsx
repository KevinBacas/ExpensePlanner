import { TYPE_PLURAL_LABELS } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import type { EntryType, Summary } from "@/lib/types";

interface SummaryCardsProps {
  summary: Summary;
  isMonthly: boolean;
}

const METRICS: { type: EntryType; sign: string; accent: string }[] = [
  { type: "income", sign: "+", accent: "text-budget-income" },
  { type: "expense", sign: "−", accent: "text-budget-expense" },
  { type: "saving", sign: "−", accent: "text-budget-saving" },
];

export function SummaryCards({ summary, isMonthly }: SummaryCardsProps) {
  const hasDeficit = summary.remaining < 0;
  const panelColors = hasDeficit ? "bg-budget-alert" : "bg-budget-positive [--budget-line:var(--budget-positive-line)]";

  return (
    <section aria-labelledby="summary-heading" className={`overflow-hidden rounded-3xl border border-budget-line ${panelColors}`}>
      <div className="grid gap-5 p-5 sm:gap-8 sm:p-8 lg:grid-cols-[1.15fr_1fr] lg:items-center">
        <div className="min-w-0">
          <h2 id="summary-heading" className="text-sm font-medium text-budget-muted">
            {isMonthly ? "Reste disponible par mois" : "Reste disponible sur l’année"}
          </h2>
          <p className={`mt-1 wrap-anywhere text-[clamp(2rem,7vw,3.8rem)] leading-[1.1] font-semibold tracking-[-0.06em] tabular-nums ${hasDeficit ? "text-budget-danger" : "text-budget-accent"}`}>
            {formatCurrency(summary.remaining)}
          </p>
          {hasDeficit && <p className="mt-2 text-sm text-budget-danger">Budget en déficit</p>}
        </div>

        <dl className="min-w-0 divide-y divide-budget-line border-t border-budget-line lg:border-t-0 lg:border-l lg:pl-8">
          {METRICS.map(({ type, sign, accent }) => {
            const amount = summary[type];
            return (
              <div key={type} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2 first:pt-3 last:pb-0 sm:py-2.5 lg:first:pt-0">
                <dt className="text-sm font-medium text-budget-muted">{TYPE_PLURAL_LABELS[type]}</dt>
                <dd className={`wrap-anywhere text-right text-sm font-semibold tabular-nums sm:text-base ${accent}`}>
                  {amount !== 0 && <>{sign}&nbsp;</>}{formatCurrency(amount)}
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
    </section>
  );
}
