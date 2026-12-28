"use client";

import { useCallback, useState } from "react";
import { ChristmasEditingContext } from "@/hooks/useChristmasEditing";
import type { ChristmasStoreSnapshot } from "@/lib/christmas/store";
import { useChristmas } from "@/hooks/useChristmas";
import { buildChristmasSettlement, type SettlementIssue } from "@/lib/christmas/settlement";
import { applyChristmasCommand, applyPersonRemoval, createChristmasEdition, getEligiblePeople, type ChristmasCommand, type RemovalPlan } from "@/lib/christmas/edition";
import { ChristmasBackupActions } from "./ChristmasBackupActions";
import { ChristmasSettlement } from "./ChristmasSettlement";
import { ChristmasRecipientCard } from "./ChristmasRecipientCard";
import { PlannerHeader } from "./PlannerHeader";
import { ChristmasChoiceField } from "./christmas/ChristmasChoiceField";
import { ChristmasFormDialog } from "./christmas/ChristmasFormDialog";
import { ChristmasPeople } from "./christmas/ChristmasPeople";
import { downloadChristmasEditions, field, fieldLabel, getPersonNames, getWriteError, primaryAction, secondaryAction } from "./christmas/ui";

export function ChristmasDashboard() {
  const { snapshot: liveSnapshot, saveEdition, restore, isCurrent, getRawData, refresh } = useChristmas();
  const [pinned, setPinned] = useState<ChristmasStoreSnapshot | null>(null);
  const snapshot = pinned ?? liveSnapshot;
  // Keep the edition behind a dialog mounted, even if another tab removes it.
  const register = useCallback(() => {
    setPinned(snapshot);
    return () => setPinned(null);
  }, [snapshot]);
  const conflicted = pinned !== null && pinned !== liveSnapshot;
  const downloadCurrent = () => {
    if (isCurrent(snapshot) && snapshot.status === "ready") downloadChristmasEditions(snapshot.editions);
  };
  const [resolution, setResolution] = useState<(SettlementIssue & { year: number }) | null>(null);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [dialog, setDialog] = useState<"edition" | "recipient" | null>(null);
  const [addingPerson, setAddingPerson] = useState(false);
  const currentYear = new Date().getFullYear();
  const years = snapshot.editions.map(({ year }) => year).sort((a, b) => b - a);
  const activeYear = selectedYear ?? (years.includes(currentYear) ? currentYear : years[0]);
  const edition = snapshot.editions.find(({ year }) => year === activeYear)
    ?? snapshot.editions.find(({ year }) => year === years[0]);

  const people = edition?.people;
  const eligible = edition ? getEligiblePeople(edition, "recipient") : [];
  const names = getPersonNames(people ?? []);
  const settlement = edition?.recipients.length && !conflicted ? buildChristmasSettlement(edition) : null;
  const pending = new Set(settlement?.status === "pending" ? settlement.issues.map(issue => issue.recipientId) : []);
  function headingId(personId: string) {
    // Imported identifiers can contain spaces or fragment delimiters.
    const id = personId.replace(/[^a-zA-Z0-9-]/g, char => `_${char.charCodeAt(0)}_`);
    return `christmas-${edition?.year}-recipient-${id}`;
  }

  async function addEdition(form: FormData) {
    const rawYear = String(form.get("year") ?? "").trim();
    if (!/^[1-9]\d{3}$/.test(rawYear)) return "Saisis une année sur quatre chiffres.";
    const year = Number(rawYear);
    if (years.includes(year)) return "Cette édition existe déjà. Tu peux la choisir dans la liste.";
    const created = createChristmasEdition(snapshot.editions, year);
    if (!created.ok) return created.reason;
    const result = await saveEdition(created.edition, snapshot);
    if (result !== "saved") return getWriteError(result);
    setResolution(null);
    setSelectedYear(year);
    return null;
  }

  async function runCommand(command: ChristmasCommand, expectedEdition = edition) {
    if (expectedEdition !== edition) return "changed" as const;
    if (!edition) return "invalid" as const;
    const result = applyChristmasCommand(edition, command);
    return result.ok ? saveEdition(result.edition, snapshot) : "invalid" as const;
  }

  async function removePerson(plan: RemovalPlan, expectedEdition = edition) {
    if (expectedEdition !== edition) return "changed" as const;
    if (!edition) return "invalid" as const;
    const result = applyPersonRemoval(edition, plan);
    return result.ok ? saveEdition(result.edition, snapshot) : "changed" as const;
  }

  async function addRecipient(form: FormData) {
    const result = await runCommand({ type: "add-recipient", personId: String(form.get("recipient") ?? "") });
    return result === "saved" ? null : getWriteError(result);
  }

  return (
    <ChristmasEditingContext.Provider value={{ register, conflicted, downloadCurrent }}>
      <a href="#christmas" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:m-3 focus:rounded-lg focus:bg-budget-surface focus:p-3">
        Aller aux cadeaux de Noël
      </a>
      <PlannerHeader active="christmas" />
      <main id="christmas" className="mx-auto w-full max-w-6xl wrap-anywhere px-5 pt-7 pb-14 sm:px-8 sm:pt-11">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
          <div>
            <h1 className="wrap-anywhere text-4xl font-semibold tracking-[-0.06em] sm:text-[3.5rem] sm:leading-none">Cadeaux de Noël</h1>
            <p className="mt-2 text-sm text-budget-muted sm:mt-3 sm:text-base">Prépare les budgets, note les achats et calcule les règlements.</p>
          </div>
          {edition && (
            <div className="flex flex-wrap items-end gap-2">
              {years.length > 1 ? (
                <label className={fieldLabel}>
                  Édition
                  <select className={field} value={edition.year} onChange={(event) => {
                    setDialog(null);
                    setResolution(null);
                    setSelectedYear(Number(event.currentTarget.value));
                  }}>
                    {years.map((year) => <option key={year} value={year}>Noël {year}</option>)}
                  </select>
                </label>
              ) : (
                <p className="inline-flex min-h-11 items-center pe-2 text-sm font-semibold">Noël {edition.year}</p>
              )}
              <button type="button" className={secondaryAction} onClick={() => setDialog("edition")}>Nouvelle édition</button>
            </div>
          )}
        </div>
        {snapshot.status === "loading" && <p role="status" className="text-sm text-budget-muted">Chargement…</p>}
        {snapshot.status === "unavailable" && (
          <div role="alert">
            <p className="mb-3 text-sm text-budget-danger">Le navigateur bloque l’accès aux données de Noël.</p>
            <button type="button" className={secondaryAction} onClick={refresh}>Réessayer la lecture</button>
          </div>
        )}
        {snapshot.status === "invalid" && <p role="alert" className="text-sm text-budget-danger">Les données de Noël enregistrées sont illisibles.</p>}
        {snapshot.status === "ready" && !edition && (
          <section aria-labelledby="create-christmas" className="rounded-2xl border border-budget-line bg-budget-surface p-5 sm:p-7">
            <h2 id="create-christmas" className="text-xl font-semibold tracking-tight">Préparer Noël</h2>
            <p className="mt-2 max-w-lg text-sm text-budget-muted">Ouvre une édition pour réunir les participations et les achats de cette année.</p>
            <button type="button" className={`mt-4 ${primaryAction}`} onClick={() => setDialog("edition")}>Créer une édition</button>
          </section>
        )}
        {edition && (
          <div key={edition.year} className="space-y-6">
            <ChristmasPeople
              edition={edition}
              addingPerson={addingPerson}
              onAddingPersonChange={setAddingPerson}
              onCommand={runCommand}
              onRemovePerson={removePerson}
            />
            <section aria-labelledby="christmas-recipients">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 id="christmas-recipients" tabIndex={-1} className="scroll-mt-4 text-xl font-semibold tracking-tight">Destinataires</h2>
                <div className="flex flex-wrap gap-2">
                  {edition.recipients.length > 0 && <a className={secondaryAction} href="#christmas-settlement">Voir le bilan</a>}
                  {eligible.length > 0 && <button type="button" className={primaryAction} onClick={() => setDialog("recipient")}>Ajouter un destinataire</button>}
                </div>
              </div>
              {edition.recipients.length > 1 && (
                <nav aria-label="Accès aux fiches" className="mb-3 flex flex-wrap gap-x-4 gap-y-1">
                  {edition.recipients.map(({ personId }) => (
                    <a key={personId} href={`#${headingId(personId)}`}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-sm font-medium text-budget-accent underline underline-offset-4 hover:bg-budget-subtle">
                      {names.get(personId)}{pending.has(personId) && " · À compléter"}
                    </a>
                  ))}
                </nav>
              )}
              {edition.recipients.length === 0 && (
                <p className="text-sm text-budget-muted">
                  {people?.length ? "Ajoute un destinataire pour préparer son cadeau." : "Ajoute d’abord les personnes de cette édition."}
                </p>
              )}
              <div className="grid gap-4">
                {edition.recipients.map((recipient) => (
                  <ChristmasRecipientCard
                    key={recipient.personId}
                    headingId={headingId(recipient.personId)}
                    recipient={recipient}
                    edition={edition}
                    people={edition.people}
                    onAddPerson={() => setAddingPerson(true)}
                    resolution={resolution?.year === edition.year && resolution.recipientId === recipient.personId ? resolution : null}
                    onReturnToSettlement={() => {
                      setResolution(null);
                      const title = document.getElementById("christmas-settlement-title");
                      title?.focus();
                      title?.scrollIntoView({ block: "start" });
                    }}
                    onCommand={runCommand}
                  />
                ))}
              </div>
            </section>
            {conflicted && <p role="alert" className="text-sm text-budget-danger">Les données de Noël ont changé. Le bilan et les sauvegardes seront disponibles après actualisation.</p>}
            {settlement && <ChristmasSettlement settlement={settlement} people={edition.people} onResolve={issue => setResolution({ ...issue, year: edition.year })} />}
          </div>
        )}
        {(snapshot.status === "ready" || snapshot.status === "invalid") && (
          <div className="mt-6">
            <ChristmasBackupActions snapshot={snapshot} onRestore={restore} isCurrent={isCurrent}
              getRawData={getRawData} refresh={refresh} suspended={conflicted} />
          </div>
        )}
        {dialog === "edition" && (
          <ChristmasFormDialog title="Créer une édition de Noël" submitLabel="Créer l’édition" onClose={() => setDialog(null)} onSubmit={addEdition}>
            <label className={fieldLabel}>
              Année
              <input className={field} name="year" inputMode="numeric" defaultValue={years.includes(currentYear) ? currentYear + 1 : currentYear} required />
            </label>
          </ChristmasFormDialog>
        )}
        {dialog === "recipient" && edition && (
          <ChristmasFormDialog title="Ajouter un destinataire" submitLabel="Ajouter le destinataire" onClose={() => setDialog(null)} onSubmit={addRecipient}
            focusAfterSave={data => headingId(String(data.get("recipient")))}>
            <ChristmasChoiceField
              name="recipient"
              label="Destinataire"
              options={eligible.map(({ id, name }) => ({ value: id, label: names.get(id) ?? name }))}
            />
          </ChristmasFormDialog>
        )}
      </main>
    </ChristmasEditingContext.Provider>
  );
}
