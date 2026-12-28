"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BudgetBackupActions, budgetFileAction } from "@/components/BudgetBackupActions";
import { BudgetIcon } from "@/components/BudgetIcon";
import { CategoryBreakdown } from "@/components/CategoryBreakdown";
import { EntryDialog } from "@/components/EntryDialog";
import { EntryList, type CategorySelection, type EntryFilter } from "@/components/EntryList";
import { ExportMarkdownButton } from "@/components/ExportMarkdownButton";
import { PlannerHeader } from "@/components/PlannerHeader";
import { SummaryCards } from "@/components/SummaryCards";
import { ViewTabs, type View } from "@/components/ViewTabs";
import { useEntries } from "@/hooks/useEntries";
import { formatCurrency } from "@/lib/format";
import type { Entry, EntryInput, EntryType } from "@/lib/types";

type Success = { kind: "add" | "update" | "remove"; data?: EntryInput; id?: string };

export function BudgetDashboard() {
  const [view, setView] = useState<View>("month");
  const [filter, setFilter] = useState<EntryFilter>("all");
  const [drilling, setDrilling] = useState(false);
  const [category, setCategory] = useState<CategorySelection | null>(null);
  const [success, setSuccess] = useState<Success | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const monthButton = useRef<HTMLButtonElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const [active, setActive] = useState<Entry | "new" | null>(null);
  const returnPosition = useRef<{ y: number; type: EntryType; category: string } | null>(null);
  const restorePosition = useRef(false);
  const focusEntry = useRef<string | null>(null);
  const {
    snapshot, entries, addEntry, removeEntry, updateEntry, restoreEntries, resetBudget, refresh,
    monthlySummary, annualSummary, annualCategoryTotals,
  } = useEntries();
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

  function reportSuccess(kind: Success["kind"], data?: EntryInput, id?: string) {
    if (kind === "add") setView("month");
    setSuccess({ kind, data, id });
    const name = data?.label || data?.category || "Entrée";
    setAnnouncement(kind === "remove" ? "Entrée supprimée." : `${name} ${kind === "add" ? "ajouté" : "modifié"}.`);
    if (category) {
      if (data?.category !== category.category || data?.type !== category.type) setCategory(null);
    } else if (kind === "remove") setFilter("all");
    else if (data && filter !== "all" && filter !== data.type) setFilter(data.type);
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
    setAnnouncement("");
    setActive("new");
  }

  const initialType = category?.type ?? (filter === "all" ? "expense" : filter);
  const backupActions = <BudgetBackupActions key="files" snapshot={snapshot} onRestore={restoreEntries} onReset={resetBudget} onRefresh={refresh}>
    {snapshot.hasKnownBudget && <ExportMarkdownButton className={budgetFileAction} entries={entries} view={view} monthlySummary={monthlySummary} annualSummary={annualSummary} />}
  </BudgetBackupActions>;

  const savedEntry = success?.id ? entries.find((entry) => entry.id === success.id) : undefined;
  const data = success?.data;
  const visibleSuccess = success && (!success.id || (savedEntry && data &&
    savedEntry.type === data.type && savedEntry.category === data.category &&
    savedEntry.label === data.label && savedEntry.amount === data.amount && savedEntry.frequency === data.frequency))
    ? success : null;
  const successName = success?.data?.label || success?.data?.category || "Entrée";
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
            {visibleSuccess.kind === "remove" ? "Entrée supprimée" : <>{successName} {visibleSuccess.kind === "add" ? "ajouté" : "modifié"} · {formatCurrency(visibleSuccess.data!.amount)} {visibleSuccess.data!.frequency === "monthly" ? "par mois" : visibleSuccess.data!.frequency === "annual" ? "par an" : "en une fois"}</>}
          </p>
          {visibleSuccess.id && <button type="button" onClick={() => showEntry(visibleSuccess.id!)} className="min-h-11 rounded-lg px-2 font-semibold text-budget-accent underline">Voir l’entrée</button>}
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
              <CategoryBreakdown totals={annualCategoryTotals} onSelect={showCategory} />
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
