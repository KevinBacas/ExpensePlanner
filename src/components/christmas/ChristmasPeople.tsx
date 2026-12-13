"use client";

import { useState } from "react";
import { createLocalId } from "@/lib/id";
import type { ChristmasWriteResult } from "@/lib/christmas/store";
import type { ChristmasEdition, ChristmasPerson } from "@/lib/christmas/types";
import { ChristmasFormDialog } from "./ChristmasFormDialog";
import { field, fieldLabel, getPersonNames, getWriteError, secondaryAction, textAction } from "./ui";

interface ChristmasPeopleProps {
  edition: ChristmasEdition;
  addingPerson: boolean;
  onAddingPersonChange: (adding: boolean) => void;
  onUpdate: (people: ChristmasPerson[]) => ChristmasWriteResult;
}

type PersonEdit = { kind: "rename" | "remove"; person: ChristmasPerson };

function canRemovePerson(edition: ChristmasEdition, id: string): boolean {
  return edition.recipients.every((recipient) =>
    recipient.personId !== id &&
    recipient.delivery?.paidById !== id &&
    recipient.pledges.every((pledge) => pledge.personId !== id) &&
    recipient.overrunShares.every((share) => share.personId !== id) &&
    recipient.purchases.every((purchase) => purchase.payments.every(({ personId }) => personId !== id)),
  );
}

export function ChristmasPeople({ edition, addingPerson, onAddingPersonChange, onUpdate }: ChristmasPeopleProps) {
  const [personEdit, setPersonEdit] = useState<PersonEdit | null>(null);
  const edit = addingPerson ? { kind: "add" as const } : personEdit;
  const names = getPersonNames(edition.people);

  function save(form: FormData): string | null {
    if (!edit) return null;
    const name = String(form.get("name") ?? "").trim();
    let people: ChristmasPerson[];

    if (edit.kind === "remove") {
      if (!canRemovePerson(edition, edit.person.id)) return "Cette personne figure encore sur une fiche.";
      people = edition.people.filter(({ id }) => id !== edit.person.id);
    } else {
      if (!name) return "Saisis un prénom ou un nom.";
      people = edit.kind === "add"
        ? [...edition.people, { id: createLocalId(), name }]
        : edition.people.map((person) => person.id === edit.person.id ? { ...person, name } : person);
    }

    const result = onUpdate(people);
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
          <summary className="min-h-11 cursor-pointer py-3 text-sm text-budget-muted">
            Gérer les personnes ({edition.people.length})
          </summary>
          <ul className="divide-y divide-budget-line">
            {edition.people.map((person) => (
              <li key={person.id} className="flex flex-wrap items-center justify-between gap-x-2 py-1">
                <span className="wrap-anywhere text-sm font-medium">{names.get(person.id)}</span>
                <div className="flex flex-wrap">
                  <button type="button" className={textAction} aria-label={`Renommer ${names.get(person.id)}`} onClick={() => setPersonEdit({ kind: "rename", person })}>Renommer</button>
                  {canRemovePerson(edition, person.id) && (
                    <button type="button" className={textAction} aria-label={`Retirer ${names.get(person.id)}`} onClick={() => setPersonEdit({ kind: "remove", person })}>Retirer</button>
                  )}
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
          submitLabel={edit.kind === "remove" ? "Retirer" : "Enregistrer"}
          onClose={() => {
            if (addingPerson) onAddingPersonChange(false);
            else setPersonEdit(null);
          }}
          onSubmit={save}
        >
          {edit.kind === "remove" ? (
            <p className="wrap-anywhere text-sm text-budget-muted">{names.get(edit.person.id)} sera retiré de cette édition.</p>
          ) : (
            <label className={fieldLabel}>
              Nom ou prénom
              <input className={field} name="name" defaultValue={edit.kind === "rename" ? edit.person.name : ""} required />
            </label>
          )}
        </ChristmasFormDialog>
      )}
    </section>
  );
}
