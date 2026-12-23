"use client";

import { useRef, useState } from "react";
import { BudgetBackupActions } from "@/components/BudgetBackupActions";
import { CategoryBreakdown } from "@/components/CategoryBreakdown";
import { EntryList } from "@/components/EntryList";
import { ExportMarkdownButton } from "@/components/ExportMarkdownButton";
import { PlannerHeader } from "@/components/PlannerHeader";
import { SummaryCards } from "@/components/SummaryCards";
import { ViewTabs, type View } from "@/components/ViewTabs";
import { useEntries } from "@/hooks/useEntries";

export function BudgetDashboard() {
  const [view, setView] = useState<View>("month");
  const monthButton = useRef<HTMLButtonElement>(null);
  const {
    snapshot, entries, addEntry, removeEntry, updateEntry, restoreEntries, resetBudget, refresh,
    monthlySummary, annualSummary, annualCategoryTotals,
  } = useEntries();
  const isMonthly = view === "month";

  return (
    <>
      <a href="#budget" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:m-3 focus:rounded-lg focus:bg-budget-surface focus:p-3">
        Aller au budget
      </a>
      <PlannerHeader active="budget" actions={snapshot.hasKnownBudget && (
        <ExportMarkdownButton
          entries={entries}
          view={view}
          monthlySummary={monthlySummary}
          annualSummary={annualSummary}
        />
      )} />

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

        {snapshot.status !== "loading" ? (
          <div className="space-y-8 sm:space-y-10">
            <BudgetBackupActions snapshot={snapshot} onRestore={restoreEntries} onReset={resetBudget} onRefresh={refresh} />
            {snapshot.hasKnownBudget && <SummaryCards summary={isMonthly ? monthlySummary : annualSummary} isMonthly={isMonthly} />}
            {isMonthly ? (
              <EntryList entries={entries} snapshot={snapshot} onAdd={addEntry} onUpdate={updateEntry}
                onRemove={removeEntry} onRestore={restoreEntries} onReset={resetBudget} onRefresh={refresh} />
            ) : snapshot.hasKnownBudget && (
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
