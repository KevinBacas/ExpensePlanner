import { TYPE_PLURAL_LABELS } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import type { EntryType, Summary } from "@/lib/types";

interface SummaryCardsProps {
  summary: Summary;
  isMonthly: boolean;
}

const METRICS: { type: EntryType; sign: string }[] = [
  { type: "income", sign: "+" },
  { type: "expense", sign: "−" },
  { type: "saving", sign: "−" },
];

export function SummaryCards({ summary, isMonthly }: SummaryCardsProps) {
  const hasDeficit = summary.remaining < 0;

  return (
    <section aria-labelledby="summary-heading" className="overflow-hidden rounded-3xl bg-[#193832] text-white">
      <div className="grid gap-5 p-5 sm:gap-8 sm:p-8 lg:grid-cols-[1.15fr_1fr] lg:items-center">
        <div className="min-w-0">
          <h2 id="summary-heading" className="text-sm font-medium text-[#c9e6da]">
            {isMonthly ? "Reste disponible par mois" : "Reste disponible sur l’année"}
          </h2>
          <p className={`mt-1 wrap-anywhere text-[clamp(2rem,7vw,3.8rem)] leading-[1.1] font-semibold tracking-[-0.06em] tabular-nums ${hasDeficit ? "text-[#ffcdc0]" : ""}`}>
            {formatCurrency(summary.remaining)}
          </p>
          {hasDeficit && <p className="mt-2 text-sm text-[#ffcdc0]">Budget en déficit</p>}
        </div>

        <dl className="min-w-0 divide-y divide-[#4a6860] border-t border-[#4a6860] lg:border-t-0 lg:border-l lg:pl-8">
          {METRICS.map(({ type, sign }) => {
            const amount = summary[type];
            return (
              <div key={type} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] items-baseline gap-3 py-2 first:pt-3 last:pb-0 sm:py-2.5 lg:first:pt-0">
                <dt className="text-sm font-medium text-[#c9e6da]">{TYPE_PLURAL_LABELS[type]}</dt>
                <dd className="wrap-anywhere text-right text-sm font-semibold tabular-nums sm:text-base">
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
