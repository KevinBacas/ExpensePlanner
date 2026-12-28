import { formatCurrency } from "@/lib/format";
import { TYPE_PLURAL_LABELS } from "@/lib/constants";
import type { BudgetProjection } from "@/lib/summary";
import type { EntryType } from "@/lib/types";

interface CategoryBreakdownProps {
  projection: BudgetProjection;
  onSelect: (type: EntryType, category: string) => void;
}

const SECTION_ORDER: EntryType[] = ["income", "expense", "saving"];
const BAR_COLORS: Record<EntryType, string> = {
  income: "bg-budget-income",
  expense: "bg-budget-expense",
  saving: "bg-budget-saving",
};

export function CategoryBreakdown({ projection, onSelect }: CategoryBreakdownProps) {
  const totals = projection.annualCategoryTotals;
  const sections = SECTION_ORDER.filter((type) => totals[type].length > 0);

  return (
    <section aria-labelledby="breakdown-heading">
      <h2 id="breakdown-heading" className="mb-4 text-2xl font-semibold tracking-[-0.04em]">
        Détail par catégorie
      </h2>
      <div className="grid gap-4 md:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))] md:items-start">
        {sections.map((type) => {
          const items = totals[type];
          const sectionTotal = projection.annualSummary[type];

          return (
            <section key={type} className="min-w-0 rounded-[1.25rem] border border-budget-line bg-budget-surface p-5 sm:p-6">
              <h3 className="mb-4 wrap-anywhere text-base font-semibold">{TYPE_PLURAL_LABELS[type]} · {formatCurrency(sectionTotal)}</h3>
              <ul className="space-y-4">
                {items.map((item) => {
                  const share = sectionTotal > 0 ? item.amount / sectionTotal : 0;
                  const basis = type === "expense" ? "des dépenses" : type === "income" ? "des revenus" : "de l’épargne";
                  const details = `${formatCurrency(item.amount)} · ${Math.round(share * 100)} % ${basis}`;
                  return (
                    <li key={item.category}>
                      <button type="button" data-budget-category={item.category} data-budget-type={type} aria-label={`Voir les entrées de ${item.category} · ${details}`}
                        onClick={() => onSelect(type, item.category)}
                        className="block min-h-11 w-full rounded-lg text-left hover:bg-budget-subtle focus-visible:outline-2 focus-visible:outline-budget-accent">
                        <span className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm">
                          <span className="min-w-0 wrap-anywhere font-medium underline decoration-budget-control underline-offset-4">{item.category}</span>
                          <span className="wrap-anywhere text-budget-muted tabular-nums">
                            {details}
                          </span>
                        </span>
                        <span aria-hidden="true" className="block h-1.5 overflow-hidden rounded-full bg-budget-subtle">
                          <span className={`block h-full rounded-full ${BAR_COLORS[type]}`} style={{ width: `${share * 100}%` }} />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </section>
  );
}
