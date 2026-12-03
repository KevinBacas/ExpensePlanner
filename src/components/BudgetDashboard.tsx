"use client";

import { useRef, useState } from "react";
import { BudgetBackupActions } from "@/components/BudgetBackupActions";
import { BudgetIcon } from "@/components/BudgetIcon";
import { CategoryBreakdown } from "@/components/CategoryBreakdown";
import { EntryList } from "@/components/EntryList";
import { ExportMarkdownButton } from "@/components/ExportMarkdownButton";
import { SummaryCards } from "@/components/SummaryCards";
import { ViewTabs, type View } from "@/components/ViewTabs";
import { useEntries } from "@/hooks/useEntries";

export function BudgetDashboard() {
  const [view, setView] = useState<View>("month");
  const monthButton = useRef<HTMLButtonElement>(null);
  const {
    loaded, entries, addEntry, removeEntry, updateEntry, restoreEntries, persistenceFailed,
    monthlySummary, annualSummary, annualCategoryTotals,
  } = useEntries();
  const isMonthly = view === "month";

  return (
    <>
      <a href="#budget" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:m-3 focus:rounded-lg focus:bg-budget-surface focus:p-3">
        Aller au budget
      </a>
      <header className="border-b border-budget-line bg-budget-surface">
        <div className="mx-auto flex min-h-17 max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
          <div className="flex items-center gap-2 text-sm font-semibold tracking-tight sm:gap-2.5 sm:text-base">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-budget-accent text-budget-on-accent">
              <BudgetIcon name="wallet" className="size-5" />
            </span>
            <span translate="no">Expense Planner</span>
          </div>
          {loaded && (
            <ExportMarkdownButton
              entries={entries}
              view={view}
              monthlySummary={monthlySummary}
              annualSummary={annualSummary}
            />
          )}
        </div>
      </header>

      <main id="budget" className="mx-auto w-full max-w-6xl px-5 pt-7 pb-14 sm:px-8 sm:pt-11">
        <div className="mb-5 flex flex-col items-start justify-between gap-4 sm:mb-7 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-4xl font-semibold tracking-[-0.06em] sm:text-[3.5rem] sm:leading-none">Mon budget</h1>
            <p className="mt-2 text-sm text-budget-muted sm:mt-3 sm:text-base">
              {isMonthly ? "Les montants annuels et ponctuels sont répartis sur 12 mois." : "Ton budget projeté sur 12 mois."}
            </p>
          </div>
          <ViewTabs view={view} onChange={setView} monthButton={monthButton} />
        </div>

        {loaded ? (
          <div className="space-y-8 sm:space-y-10">
            <BudgetBackupActions entries={entries} onRestore={restoreEntries} persistenceFailed={persistenceFailed} />
            <SummaryCards summary={isMonthly ? monthlySummary : annualSummary} isMonthly={isMonthly} />
            {isMonthly ? (
              <EntryList entries={entries} onAdd={addEntry} onUpdate={updateEntry} onRemove={removeEntry} />
            ) : (
              <CategoryBreakdown
                totals={annualCategoryTotals}
                onShowMonth={() => {
                  setView("month");
                  monthButton.current?.focus();
                }}
              />
            )}
          </div>
        ) : (
          <p role="status" className="py-16 text-center text-sm text-budget-muted">Chargement…</p>
        )}
      </main>
    </>
  );
}
