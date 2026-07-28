"use client";

import { useState } from "react";
import { CategoryBreakdown } from "@/components/CategoryBreakdown";
import { EntryList } from "@/components/EntryList";
import { ExportMarkdownButton } from "@/components/ExportMarkdownButton";
import { SummaryCards } from "@/components/SummaryCards";
import { ViewTabs, type View } from "@/components/ViewTabs";
import { useEntries } from "@/hooks/useEntries";

export default function Home() {
  const [view, setView] = useState<View>("month");
  const {
    loaded,
    entries,
    addEntry,
    removeEntry,
    updateEntry,
    monthlySummary,
    annualSummary,
    annualCategoryTotals,
  } = useEntries();

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-8 sm:py-12">
      <header className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Mon budget type
        </h1>
        <p className="mt-1 text-slate-500 dark:text-slate-400">
          Définis un mois type et visualise ce qu&apos;il représente sur 12 mois,
          catégorie par catégorie.
        </p>
      </header>

      <div className="mb-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <ViewTabs view={view} onChange={setView} />
        {loaded && (
          <ExportMarkdownButton
            entries={entries}
            view={view}
            monthlySummary={monthlySummary}
            annualSummary={annualSummary}
          />
        )}
      </div>

      {!loaded ? (
        <div className="py-16 text-center text-slate-400">Chargement…</div>
      ) : view === "month" ? (
        <div className="space-y-8">
          <SummaryCards summary={monthlySummary} remainingLabel="Reste / mois" />
          <p className="text-center text-sm text-slate-400 dark:text-slate-500">
            Résumé en moyenne mensuelle : les entrées annuelles et ponctuelles sont
            lissées sur 12 mois.
          </p>
          <EntryList
            entries={entries}
            onAdd={addEntry}
            onUpdate={updateEntry}
            onRemove={removeEntry}
          />
        </div>
      ) : (
        <div className="space-y-8">
          <SummaryCards summary={annualSummary} remainingLabel="Reste / an" />
          <p className="text-center text-sm text-slate-400 dark:text-slate-500">
            Projection sur 12 mois à partir de ton mois type.
          </p>
          <CategoryBreakdown totals={annualCategoryTotals} />
        </div>
      )}
    </main>
  );
}
