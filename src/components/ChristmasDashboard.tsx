"use client";

import { useState } from "react";
import { useChristmas } from "@/hooks/useChristmas";
import { buildChristmasSettlement } from "@/lib/christmas/settlement";
import type { ChristmasRecipient } from "@/lib/christmas/types";
import { ChristmasBackupActions } from "./ChristmasBackupActions";
import { ChristmasSettlement } from "./ChristmasSettlement";
import { ChristmasRecipientCard } from "./ChristmasRecipientCard";
import { PlannerHeader } from "./PlannerHeader";
import { ChristmasChoiceField } from "./christmas/ChristmasChoiceField";
import { ChristmasFormDialog } from "./christmas/ChristmasFormDialog";
import { ChristmasPeople } from "./christmas/ChristmasPeople";
import { field, fieldLabel, getPersonNames, getWriteError, primaryAction, secondaryAction } from "./christmas/ui";

export function ChristmasDashboard() {
  const { snapshot, saveEdition, restore } = useChristmas();
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [dialog, setDialog] = useState<"edition" | "recipient" | null>(null);
  const [addingPerson, setAddingPerson] = useState(false);
  const currentYear = new Date().getFullYear();
  const years = snapshot.editions.map(({ year }) => year).sort((a, b) => b - a);
  const activeYear = selectedYear ?? (years.includes(currentYear) ? currentYear : years[0]);
  const edition = snapshot.editions.find(({ year }) => year === activeYear)
    ?? snapshot.editions.find(({ year }) => year === years[0]);

  const people = edition?.people;
  const eligible = edition ? edition.people.filter(({ id }) => !edition.recipients.some(({ personId }) => personId === id)) : [];
  const names = getPersonNames(people ?? []);

  function addEdition(form: FormData): string | null {
    const rawYear = String(form.get("year") ?? "").trim();
    if (!/^[1-9]\d{3}$/.test(rawYear)) return "Saisis une année sur quatre chiffres.";
    const year = Number(rawYear);
    if (years.includes(year)) return "Cette édition existe déjà. Tu peux la choisir dans la liste.";
    const result = saveEdition({ year, people: [], recipients: [] });
    if (result !== "saved") return getWriteError(result);
    setSelectedYear(year);
    return null;
  }

  function addRecipient(form: FormData): string | null {
    if (!edition) return "Choisis d’abord une édition.";
    const personId = String(form.get("recipient") ?? "");
    if (!eligible.some(({ id }) => id === personId)) return "Choisis un destinataire disponible.";
    const recipient: ChristmasRecipient = { personId, pledges: [], purchases: [], overrunShares: [], delivery: null };
    const result = saveEdition({ ...edition, recipients: [...edition.recipients, recipient] });
    return result === "saved" ? null : getWriteError(result);
  }

  return (
    <>
      <a href="#christmas" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:m-3 focus:rounded-lg focus:bg-budget-surface focus:p-3">
        Aller aux cadeaux de Noël
      </a>
      <PlannerHeader active="christmas" />
      <main id="christmas" className="mx-auto w-full max-w-6xl px-5 pt-7 pb-14 sm:px-8 sm:pt-11">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
          <div>
            <h1 className="text-4xl font-semibold tracking-[-0.06em] sm:text-[3.5rem] sm:leading-none">Cadeaux de Noël</h1>
            <p className="mt-2 text-sm text-budget-muted sm:mt-3 sm:text-base">Prépare les budgets, note les achats et calcule les règlements.</p>
          </div>
          {edition && (
            <div className="flex flex-wrap items-end gap-2">
              {years.length > 1 ? (
                <label className={fieldLabel}>
                  Édition
                  <select className={field} value={edition.year} onChange={(event) => {
                    setDialog(null);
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
        {snapshot.status === "unavailable" && <p role="alert" className="text-sm text-budget-danger">Le navigateur bloque l’accès aux données de Noël.</p>}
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
              onUpdate={(updatedPeople) => saveEdition({ ...edition, people: updatedPeople })}
            />
            <section aria-labelledby="christmas-recipients">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 id="christmas-recipients" className="text-xl font-semibold tracking-tight">Destinataires</h2>
                <div className="flex flex-wrap gap-2">
                  {edition.recipients.length > 0 && <a className={secondaryAction} href="#christmas-settlement">Voir le bilan</a>}
                  {eligible.length > 0 && <button type="button" className={primaryAction} onClick={() => setDialog("recipient")}>Ajouter un destinataire</button>}
                </div>
              </div>
              {edition.recipients.length === 0 && (
                <p className="text-sm text-budget-muted">
                  {people?.length ? "Ajoute un destinataire pour préparer son cadeau." : "Ajoute d’abord les personnes de cette édition."}
                </p>
              )}
              <div className="grid gap-4">
                {edition.recipients.map((recipient) => (
                  <ChristmasRecipientCard
                    key={recipient.personId}
                    recipient={recipient}
                    people={edition.people}
                    onAddPerson={() => setAddingPerson(true)}
                    onUpdate={(updated) => saveEdition({
                      ...edition,
                      recipients: edition.recipients.map((item) => item.personId === updated.personId ? updated : item),
                    })}
                    onRemove={() => saveEdition({
                      ...edition,
                      recipients: edition.recipients.filter(({ personId }) => personId !== recipient.personId),
                    })}
                  />
                ))}
              </div>
            </section>
            {edition.recipients.length > 0 && <ChristmasSettlement settlement={buildChristmasSettlement(edition)} people={edition.people} />}
          </div>
        )}
        {(snapshot.status === "ready" || snapshot.status === "invalid") && (
          <div className="mt-6"><ChristmasBackupActions snapshot={snapshot} onRestore={restore} /></div>
        )}
        {dialog === "edition" && (
          <ChristmasFormDialog title="Créer une édition de Noël" submitLabel="Créer l’édition" onClose={() => setDialog(null)} onSubmit={addEdition}>
            <label className={fieldLabel}>
              Année
              <input className={field} name="year" inputMode="numeric" defaultValue={years.includes(currentYear) ? currentYear + 1 : currentYear} required />
            </label>
          </ChristmasFormDialog>
        )}
        {dialog === "recipient" && (
          <ChristmasFormDialog title="Ajouter un destinataire" submitLabel="Ajouter le destinataire" onClose={() => setDialog(null)} onSubmit={addRecipient}>
            <ChristmasChoiceField
              name="recipient"
              label="Destinataire"
              options={eligible.map(({ id, name }) => ({ value: id, label: names.get(id) ?? name }))}
            />
          </ChristmasFormDialog>
        )}
      </main>
    </>
  );
}
