"use client";

import { useChristmasEditing } from "@/hooks/useChristmasEditing";
import { useState } from "react";
import { createLocalId } from "@/lib/id";
import { planPersonRemoval, type ChristmasCommand, type RemovalPlan } from "@/lib/christmas/edition";
import { formatGiftMoney } from "@/lib/christmas/money";
import type { ChristmasWriteResult } from "@/lib/christmas/store";
import type { ChristmasEdition, ChristmasPerson } from "@/lib/christmas/types";
import { ChristmasFormDialog } from "./ChristmasFormDialog";
import { field, fieldLabel, getPersonNames, getWriteError, secondaryAction, textAction } from "./ui";

interface ChristmasPeopleProps {
  edition: ChristmasEdition;
  addingPerson: boolean;
  onAddingPersonChange: (adding: boolean) => void;
  onCommand: (command: ChristmasCommand, expectedEdition?: ChristmasEdition) => Promise<ChristmasWriteResult>;
  onRemovePerson: (plan: RemovalPlan, expectedEdition?: ChristmasEdition) => Promise<ChristmasWriteResult>;
}
type PersonEdit = { kind: "rename"; person: ChristmasPerson } | { kind: "remove"; plan: RemovalPlan };

export function ChristmasPeople({ edition, addingPerson, onAddingPersonChange, onCommand, onRemovePerson }: ChristmasPeopleProps) {
  const { downloadCurrent, conflicted } = useChristmasEditing();
  const [personEdit, setPersonEdit] = useState<PersonEdit | null>(null);
  const [openedEdition, setOpenedEdition] = useState(edition);
  const edit = addingPerson ? { kind: "add" as const } : personEdit;
  const names = getPersonNames(edition.people);

  function remove(personId: string) {
    const plan = planPersonRemoval(edition, personId);
    if (plan.ok) { setOpenedEdition(edition); setPersonEdit({ kind: "remove", plan }); }
  }

  async function save(form: FormData) {
    if (!edit) return null;
    let result: ChristmasWriteResult;
    if (edit.kind === "remove") {
      result = await onRemovePerson(edit.plan, openedEdition);
    } else {
      const name = String(form.get("name") ?? "").trim();
      result = await onCommand(edit.kind === "add" ? { type: "add-person", personId: createLocalId(), name }
        : { type: "rename-person", personId: edit.person.id, name }, edit.kind === "add" ? edition : openedEdition);
    }
    return result === "saved" ? null : getWriteError(result);
  }

  return (
    <section aria-labelledby="christmas-people" className="rounded-2xl border border-budget-line bg-budget-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="christmas-people" tabIndex={-1} className="scroll-mt-8 text-lg font-semibold">Personnes</h2>
        <button type="button" className={secondaryAction} onClick={() => onAddingPersonChange(true)}>Ajouter une personne</button>
      </div>
      {edition.people.length === 0 ? (
        <p className="mt-2 text-sm text-budget-muted">Ajoute les proches qui participent, ceux qui avancent les achats et ceux qui reçoivent un cadeau.</p>
      ) : (
        <details className="mt-1">
          <summary className="min-h-11 cursor-pointer py-3 text-sm text-budget-muted">Gérer les personnes ({edition.people.length})</summary>
          <ul className="divide-y divide-budget-line">
            {edition.people.map(person => (
              <li key={person.id} className="flex flex-wrap items-center justify-between gap-x-2 py-1">
                <span className="wrap-anywhere text-sm font-medium">{names.get(person.id)}</span>
                <div className="flex flex-wrap">
                  <button type="button" className={textAction} aria-label={`Renommer ${names.get(person.id)}`} onClick={() => { setOpenedEdition(edition); setPersonEdit({ kind: "rename", person }); }}>Renommer</button>
                  <button type="button" className={textAction} aria-label={`Retirer ${names.get(person.id)}`} onClick={() => remove(person.id)}>Retirer</button>
                </div>
              </li>
            ))}
          </ul>
        </details>
      )}
      {edit && (
        <ChristmasFormDialog
          title={edit.kind === "add" ? "Ajouter une personne" : edit.kind === "rename" ? "Renommer la personne" : "Retirer la personne ?"}
          destructive={edit.kind === "remove"}
          submitLabel={edit.kind === "remove" ? "Retirer la personne" : "Enregistrer"}
          onClose={() => { if (addingPerson) onAddingPersonChange(false); else setPersonEdit(null); }}
          onSubmit={save}
        >
          {edit.kind === "remove" ? (
            <>
              <RemovalSummary plan={edit.plan} names={names} />
              <button type="button" className={secondaryAction} disabled={conflicted} onClick={downloadCurrent}>Sauvegarder Noël avant le retrait</button>
            </>
          ) : (
            <label className={fieldLabel}>Nom ou prénom
              <input className={field} name="name" defaultValue={edit.kind === "rename" ? edit.person.name : ""} required />
            </label>
          )}
        </ChristmasFormDialog>
      )}
    </section>
  );
}

function RemovalSummary({ plan, names }: { plan: RemovalPlan; names: Map<string, string> }) {
  const r = plan.impact.removedRecipient;
  const sum = (rows: { cents: number }[]) => rows.reduce((s, row) => s + row.cents, 0);
  const advances = new Map<string, number>();
  for (const purchase of r?.purchases ?? []) {
    for (const { personId, cents } of purchase.payments) {
      advances.set(personId, (advances.get(personId) ?? 0) + cents);
    }
  }
  const metrics = [
    ["plannedCents", "Budget prévu"], ["spentCents", "Achats avancés"],
    ["remainderCents", "Reste à offrir"], ["overrunCents", "Dépassement"],
  ] as const;
  const person = names.get(plan.personId);
  return <div className="space-y-3 wrap-anywhere text-sm">
    <p>Tu vas retirer <strong>{person}</strong> de cette édition.</p>
    {r && <section className="space-y-1">
      <h3 className="font-semibold">Fiche entière de {person}</h3>
      {advances.size > 0 && <>
        <p>Les {formatGiftMoney(sum(r.purchases.flatMap(p => p.payments)))} d’achats seront retirés du bilan, y compris les avances suivantes.</p>
        <ul className="list-disc ps-5">{Array.from(advances, ([id, cents]) =>
          <li key={id}>{names.get(id)} · {formatGiftMoney(cents)}</li>)}</ul>
        <p className="text-budget-muted">Achats retirés · {r.purchases.map(p => p.label).join(", ")}</p>
      </>}
      {r.pledges.length > 0 && <p>Participations retirées · {formatGiftMoney(sum(r.pledges))}</p>}
      {r.overrunShares.length > 0 && <p>Compléments retirés · {formatGiftMoney(sum(r.overrunShares))}</p>}
      {r.delivery && <p>Remise supprimée.</p>}
    </section>}
    {plan.impact.affected.some(row => row.removedPurchaseCents > 0) &&
      <p>Sur les autres fiches, seules les avances de {person} seront retirées. Les avances des autres acheteurs seront conservées.</p>}
    {plan.impact.affected.map(row => <section key={row.recipientId} className="space-y-1 border-t border-budget-line pt-2">
      <h3 className="font-semibold">Fiche de {names.get(row.recipientId)}</h3>
      {row.removedPledgeCents > 0 && <p>Participations retirées · {formatGiftMoney(row.removedPledgeCents)}</p>}
      {row.removedOverrunCents > 0 && <p>Compléments retirés · {formatGiftMoney(row.removedOverrunCents)}</p>}
      {row.purchases.map(p => <p key={p.id}>{p.label} · {formatGiftMoney(p.cents)} retirés · {p.removed ? "achat retiré" : "achat partagé conservé"}</p>)}
      {row.deliveryRemoved && <p>Remise supprimée.</p>}
      {metrics.map(([key, label]) => row.before[key] !== row.after[key] && (
        <p key={key} className="text-budget-muted">{label} {formatGiftMoney(row.before[key])} → {formatGiftMoney(row.after[key])}</p>
      ))}
    </section>)}
  </div>;
}
