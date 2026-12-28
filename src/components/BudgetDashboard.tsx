"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BudgetBackupActions, budgetFileAction } from "@/components/BudgetBackupActions";
import { BudgetIcon } from "@/components/BudgetIcon";
import { CategoryBreakdown } from "@/components/CategoryBreakdown";
import { EntryDialog, type EntrySuccess } from "@/components/EntryDialog";
import { EntryList, type CategorySelection, type EntryFilter } from "@/components/EntryList";
import { ExportMarkdownButton } from "@/components/ExportMarkdownButton";
import { PlannerHeader } from "@/components/PlannerHeader";
import { SummaryCards } from "@/components/SummaryCards";
import { ViewTabs, type View } from "@/components/ViewTabs";
import { useEntries } from "@/hooks/useEntries";
import { formatCurrency } from "@/lib/format";
import { sameEntryInput } from "@/lib/budget-entry";
import type { Entry, EntryType } from "@/lib/types";

function successMessage(success: EntrySuccess) {
  if (success.kind === "remove") return "Entrée supprimée";
  const { label, category } = success.data;
  return `${label || category} ${success.kind === "add" ? "ajouté" : "modifié"}`;
}

export function BudgetDashboard() {
  const [view, setView] = useState<View>("month");
  const [filter, setFilter] = useState<EntryFilter>("all");
  const [drilling, setDrilling] = useState(false);
  const [category, setCategory] = useState<CategorySelection | null>(null);
  const [success, setSuccess] = useState<EntrySuccess | null>(null);
  const monthButton = useRef<HTMLButtonElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const [active, setActive] = useState<Entry | "new" | null>(null);
  const returnPosition = useRef<{ y: number; type: EntryType; category: string } | null>(null);
  const restorePosition = useRef(false);
  const focusEntry = useRef<string | null>(null);
  const {
    snapshot, projection, addEntry, removeEntry, updateEntry, restoreEntries, resetBudget, refresh,
  } = useEntries();
  const { entries, monthlySummary, annualSummary } = projection;
  const empty = snapshot.hasKnownBudget && entries.length === 0;
  const isMonthly = empty || view === "month";
  const filesFirst = snapshot.status !== "ready" || !snapshot.canWrite || empty;

  useLayoutEffect(() => {
    if (view === "annual" && restorePosition.current && returnPosition.current) {
      const position = returnPosition.current;
      const button = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-budget-category]"))
        .find((element) => element.dataset.budgetCategory === position.category && element.dataset.budgetType === position.type);
      (button ?? monthButton.current)?.focus({ preventScroll: true });
      window.scrollTo(0, position.y);
      restorePosition.current = false;
      returnPosition.current = null;
    }
    if (view === "month" && focusEntry.current) {
      const element = document.getElementById(`budget-entry-${focusEntry.current}`);
      if (element) { element.scrollIntoView({ block: "center" }); element.focus({ preventScroll: true }); }
      focusEntry.current = null;
    }
  }, [view, filter, category, success]);

  useEffect(() => {
    if (!success) return;
    const timeout = window.setTimeout(() => setSuccess(null), 12000);
    return () => window.clearTimeout(timeout);
  }, [success]);

  function changeView(next: View) {
    if (next === "annual" && returnPosition.current) restorePosition.current = true;
    if (next === "annual") { setCategory(null); setDrilling(false); }
    setView(next);
  }

  function showCategory(type: EntryType, selected: string) {
    returnPosition.current = { y: window.scrollY, type, category: selected };
    setDrilling(true);
    setCategory({ type, category: selected });
    setView("month");
    requestAnimationFrame(() => document.getElementById("entry-heading")?.focus());
  }

  function returnToProjection() {
    restorePosition.current = true;
    setDrilling(false);
    setCategory(null);
    setView("annual");
  }

  function reportSuccess(result: EntrySuccess) {
    setSuccess(result);
    if (result.kind === "add") setView("month");
    const data = result.kind === "remove" ? null : result.data;
    if (category) {
      if (data?.category !== category.category || data?.type !== category.type) setCategory(null);
    } else if (!data) setFilter("all");
    else if (filter !== "all" && filter !== data.type) setFilter(data.type);
  }

  function showEntry(id: string) {
    const entry = entries.find((item) => item.id === id);
    if (!entry) return;
    const element = document.getElementById(`budget-entry-${id}`);
    if (element) {
      element.scrollIntoView({ block: "center" });
      element.focus({ preventScroll: true });
      return;
    }
    focusEntry.current = id;
    setCategory(null);
    setFilter("all");
    setView("month");
  }

  function startEntry() {
    setSuccess(null);
    setActive("new");
  }

  const initialType = category?.type ?? (filter === "all" ? "expense" : filter);
  const backupActions = <BudgetBackupActions key="files" snapshot={snapshot} onRestore={restoreEntries} onReset={resetBudget} onRefresh={refresh}>
    {snapshot.hasKnownBudget && <ExportMarkdownButton className={budgetFileAction} projection={projection} view={view} />}
  </BudgetBackupActions>;

  const saved = success && success.kind !== "remove" ? success : null;
  const entryId = saved?.id;
  const visibleSuccess = saved && entryId && !entries.some(entry =>
    entry.id === entryId && sameEntryInput(entry, saved.data)
  ) ? null : success;
  const announcement = visibleSuccess ? successMessage(visibleSuccess) : "";
  return (
    <>
      <a href="#budget" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:m-3 focus:rounded-lg focus:bg-budget-surface focus:p-3">
        Aller au budget
      </a>
      <PlannerHeader active="budget" />
      <main id="budget" className="mx-auto w-full max-w-6xl px-5 pt-7 pb-14 wrap-anywhere sm:px-8 sm:pt-11">
        <div className={`mb-5 grid items-center gap-x-3 gap-y-3 sm:mb-7 sm:gap-y-2 ${empty ? "sm:grid-cols-[1fr_auto]" : "min-[23rem]:grid-cols-[1fr_auto]"}`}>
          <h1 className="wrap-anywhere text-4xl font-semibold tracking-[-0.06em] sm:text-[3.5rem] sm:leading-none">Mon budget</h1>
          <p className="text-sm text-budget-muted min-[23rem]:col-span-full sm:col-span-1 sm:text-base">
            {empty ? "Commence par un revenu, une dépense ou une épargne." : isMonthly ? "Les montants annuels et ponctuels sont répartis sur 12 mois." : "Ton budget projeté sur 12 mois."}
          </p>
          {snapshot.hasKnownBudget && <button ref={addButton} type="button" disabled={!snapshot.canWrite}
            onClick={startEntry}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-budget-accent px-4 text-sm font-semibold text-budget-on-accent hover:bg-budget-accent-hover disabled:opacity-50 sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:self-end ${empty ? "" : "min-[23rem]:col-start-2 min-[23rem]:row-start-1"}`}>
            <BudgetIcon name="plus" className="size-4 shrink-0" />
            {empty ? "Ajouter ma première entrée" : <span>Ajouter<span className="sr-only sm:not-sr-only"> une entrée</span></span>}
          </button>}
        </div>
        <p role="status" className="sr-only">{announcement}</p>
        {visibleSuccess && <div className="mb-5 flex flex-wrap items-center gap-2 rounded-xl border border-budget-line bg-budget-positive p-3 text-sm">
          <p className="min-w-0 wrap-anywhere font-semibold">
            {announcement}
            {saved && <> · {formatCurrency(saved.data.amount)} {saved.data.frequency === "monthly" ? "par mois" : saved.data.frequency === "annual" ? "par an" : "en une fois"}</>}
          </p>
          {entryId && <button type="button" onClick={() => showEntry(entryId)} className="min-h-11 rounded-lg px-2 font-semibold text-budget-accent underline">Voir l’entrée</button>}
          <button type="button" aria-label="Fermer la confirmation" onClick={() => setSuccess(null)} className="ml-auto grid size-11 place-items-center rounded-lg hover:bg-budget-subtle"><BudgetIcon name="close" className="size-4" /></button>
        </div>}
        {snapshot.hasKnownBudget && !empty && <div className="mb-5">
          <ViewTabs view={view} onChange={changeView} monthButton={monthButton} />
        </div>}
        {snapshot.status !== "loading" ? (
          <div className="space-y-8 sm:space-y-10">
            {filesFirst && backupActions}
            {snapshot.hasKnownBudget && !empty && <SummaryCards summary={isMonthly ? monthlySummary : annualSummary} isMonthly={isMonthly} />}
            {snapshot.hasKnownBudget && !empty && (isMonthly ? <>
              {drilling && <button type="button" onClick={returnToProjection} className="min-h-11 rounded-lg px-3 text-sm font-semibold text-budget-accent hover:bg-budget-subtle">Retour à la projection</button>}
              <EntryList entries={entries} canWrite={snapshot.canWrite} filter={filter} onFilter={setFilter}
                category={category} onClearCategory={() => setCategory(null)} onAdd={startEntry} onEdit={setActive} />
            </> : (
              <CategoryBreakdown projection={projection} onSelect={showCategory} />
            ))}
            {!filesFirst && backupActions}
          </div>
        ) : <p role="status" className="py-16 text-center text-sm text-budget-muted">Chargement…</p>}
        {active !== null && (
          <EntryDialog
            entry={active === "new" ? undefined : active}
            initialType={initialType}
            snapshot={snapshot}
            onAdd={addEntry} onUpdate={updateEntry} onRemove={removeEntry}
            onRestore={restoreEntries} onReset={resetBudget} onRefresh={refresh}
            onSuccess={reportSuccess}
            onClose={(restoreAddFocus) => {
              setActive(null);
              if (restoreAddFocus || view === "annual") addButton.current?.focus();
            }}
          />
        )}
      </main>
    </>
  );
}
