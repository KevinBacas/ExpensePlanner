import Link from "next/link";
import { BudgetIcon } from "./BudgetIcon";

interface PlannerHeaderProps {
  active: "budget" | "christmas";
}

const sections = [
  { id: "budget", href: "/", label: "Mon budget" },
  { id: "christmas", href: "/noel", label: "Cadeaux de Noël" },
] as const;

export function PlannerHeader({ active }: PlannerHeaderProps) {
  return (
    <header className="border-b border-budget-line bg-budget-surface">
      <div className="mx-auto flex min-h-17 max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-1 px-5 py-2 sm:px-8">
        <div className="flex min-w-0 items-center gap-2 wrap-anywhere text-sm font-semibold tracking-tight sm:gap-2.5 sm:text-base">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-budget-accent text-budget-on-accent">
            <BudgetIcon name="wallet" className="size-5" />
          </span>
          <span translate="no">Expense Planner</span>
        </div>
        <nav aria-label="Navigation principale" className="order-last flex w-full flex-wrap gap-1 sm:order-none sm:w-auto">
          {sections.map(({ id, href, label }) => (
            <Link
              key={id}
              href={href}
              aria-current={active === id ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium hover:bg-budget-subtle ${active === id ? "bg-budget-subtle text-budget-ink" : "text-budget-muted"}`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
