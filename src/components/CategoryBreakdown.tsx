import { BudgetIcon } from "./BudgetIcon";
import { formatCurrency } from "@/lib/format";
import { TYPE_PLURAL_LABELS } from "@/lib/constants";
import type { CategoryTotal, EntryType } from "@/lib/types";

interface CategoryBreakdownProps {
  totals: Record<EntryType, CategoryTotal[]>;
  onShowMonth: () => void;
}

const SECTION_ORDER: EntryType[] = ["income", "expense", "saving"];
const BAR_COLORS: Record<EntryType, string> = {
  income: "bg-[#548d75] dark:bg-[#a8e3cc]",
  expense: "bg-[#ba7458] dark:bg-[#f5bb9e]",
  saving: "bg-[#8976b4] dark:bg-[#dcd0fa]",
};

export function CategoryBreakdown({ totals, onShowMonth }: CategoryBreakdownProps) {
  const sections = SECTION_ORDER.filter((type) => totals[type].length > 0);

  return (
    <section aria-labelledby="breakdown-heading">
      <h2 id="breakdown-heading" className="mb-4 text-2xl font-semibold tracking-[-0.04em]">
        Détail par catégorie
      </h2>
      {sections.length === 0 ? (
        <div className="rounded-[1.25rem] border border-budget-line bg-budget-surface px-5 py-10 text-center sm:py-12">
          <span className="mx-auto mb-3 grid size-11 place-items-center rounded-xl bg-budget-subtle text-budget-accent">
            <BudgetIcon name="list" className="size-5" />
          </span>
          <p className="font-semibold">Ta projection est vide</p>
          <p className="mt-1 text-sm text-budget-muted">Ajoute des entrées au mois type pour voir leurs totaux sur l’année.</p>
          <button type="button" onClick={onShowMonth} className="mt-3 min-h-11 rounded-lg px-3 text-sm font-semibold text-budget-accent hover:bg-budget-subtle">
            Revenir au mois type
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))] md:items-start">
          {sections.map((type) => {
            const items = totals[type];
            const sectionTotal = items.reduce((sum, item) => sum + item.amount, 0);

            return (
              <section key={type} className="min-w-0 rounded-[1.25rem] border border-budget-line bg-budget-surface p-5 sm:p-6">
                <h3 className="mb-4 text-base font-semibold">{TYPE_PLURAL_LABELS[type]}</h3>
                <ul className="space-y-4">
                  {items.map((item) => {
                    const share = sectionTotal > 0 ? item.amount / sectionTotal : 0;
                    return (
                      <li key={item.category}>
                        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm">
                          <span className="min-w-0 wrap-anywhere font-medium">{item.category}</span>
                          <span className="wrap-anywhere text-budget-muted tabular-nums">
                            {formatCurrency(item.amount)} · {Math.round(share * 100)} %
                          </span>
                        </div>
                        <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-budget-subtle">
                          <div className={`h-full rounded-full ${BAR_COLORS[type]}`} style={{ width: `${share * 100}%` }} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
}
