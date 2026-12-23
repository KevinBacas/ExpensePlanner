"use client";

import { useState } from "react";
import { createLocalId } from "@/lib/id";
import { planPersonRemoval, type ChristmasCommand, type RemovalPlan } from "@/lib/christmas/edition";
import { formatGiftMoney } from "@/lib/christmas/money";
import type { ChristmasWriteResult } from "@/lib/christmas/store";
import type { ChristmasEdition, ChristmasPerson } from "@/lib/christmas/types";
import { ChristmasFormDialog } from "./ChristmasFormDialog";
import { downloadChristmasEditions, field, fieldLabel, getPersonNames, getWriteError, secondaryAction, textAction } from "./ui";

interface ChristmasPeopleProps {
  edition: ChristmasEdition;
  editions: ChristmasEdition[];
  addingPerson: boolean;
  onAddingPersonChange: (adding: boolean) => void;
  onCommand: (command: ChristmasCommand) => ChristmasWriteResult;
  onRemovePerson: (plan: RemovalPlan) => ChristmasWriteResult;
}
type PersonEdit = { kind: "rename"; person: ChristmasPerson } | { kind: "remove"; plan: RemovalPlan };

export function ChristmasPeople({ edition, editions, addingPerson, onAddingPersonChange, onCommand, onRemovePerson }: ChristmasPeopleProps) {
  const [personEdit, setPersonEdit] = useState<PersonEdit | null>(null);
  const edit = addingPerson ? { kind: "add" as const } : personEdit;
  const names = getPersonNames(edition.people);

  function remove(personId: string) {
    const plan = planPersonRemoval(edition, personId);
    if (plan.ok) setPersonEdit({ kind: "remove", plan });
  }

  function save(form: FormData): string | null {
    if (!edit) return null;
    let result: ChristmasWriteResult;
    if (edit.kind === "remove") {
      result = onRemovePerson(edit.plan);
      if (result === "changed" && JSON.stringify(edition) !== edit.plan.reference) {
        remove(edit.plan.personId);
        return "L’édition a changé. Vérifie le nouvel aperçu avant de confirmer.";
      }
    } else {
      const name = String(form.get("name") ?? "").trim();
      result = onCommand(edit.kind === "add" ? { type: "add-person", personId: createLocalId(), name }
        : { type: "rename-person", personId: edit.person.id, name });
    }
    return result === "saved" ? null : getWriteError(result);
  }

  return (
    <section aria-labelledby="christmas-people" className="rounded-2xl border border-budget-line bg-budget-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="christmas-people" className="text-lg font-semibold">Personnes</h2>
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
                  <button type="button" className={textAction} aria-label={`Renommer ${names.get(person.id)}`} onClick={() => setPersonEdit({ kind: "rename", person })}>Renommer</button>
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
              <button type="button" className={secondaryAction} onClick={() => downloadChristmasEditions(editions)}>Sauvegarder Noël avant le retrait</button>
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
  return <div className="space-y-3 text-sm">
    <p>Retirer {names.get(plan.personId)} de cette édition supprimera les lignes financières indiquées.</p>
    {r && <section>
      <h3 className="font-semibold">Fiche entière de {names.get(r.personId)}</h3>
      <p>Participations {formatGiftMoney(sum(r.pledges))} · Compléments {formatGiftMoney(sum(r.overrunShares))} · Achats {formatGiftMoney(sum(r.purchases.flatMap(p => p.payments)))}</p>
      {r.purchases.map(p => <p key={p.id}>{p.label} · {formatGiftMoney(sum(p.payments))} · achat retiré</p>)}
      {r.delivery && <p>Remise supprimée.</p>}
    </section>}
    {plan.impact.affected.map(row => <section key={row.recipientId} className="border-t border-budget-line pt-2">
      <h3 className="font-semibold">Fiche de {names.get(row.recipientId)}</h3>
      <p>Participations retirées {formatGiftMoney(row.removedPledgeCents)} · Compléments retirés {formatGiftMoney(row.removedOverrunCents)} · Avances retirées {formatGiftMoney(row.removedPurchaseCents)}</p>
      {row.purchases.map(p => <p key={p.id}>{p.label} · {formatGiftMoney(p.cents)} · {p.removed ? "achat retiré" : "achat partagé conservé"}</p>)}
      {row.deliveryRemoved && <p>Remise supprimée.</p>}
      <p>Budget prévu {formatGiftMoney(row.before.plannedCents)} → {formatGiftMoney(row.after.plannedCents)}</p>
      <p>Achats avancés {formatGiftMoney(row.before.spentCents)} → {formatGiftMoney(row.after.spentCents)}</p>
      <p>Reste à offrir {formatGiftMoney(row.before.remainderCents)} → {formatGiftMoney(row.after.remainderCents)}</p>
      <p>Dépassement {formatGiftMoney(row.before.overrunCents)} → {formatGiftMoney(row.after.overrunCents)}</p>
    </section>)}
    <p>Les avances des autres acheteurs seront conservées.</p>
  </div>;
}
