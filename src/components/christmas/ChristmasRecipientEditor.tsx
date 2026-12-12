"use client";

import { parseEuroCents } from "@/lib/christmas/money";
import { getRecipientTotals } from "@/lib/christmas/settlement";
import { createLocalId } from "@/lib/id";
import type { ChristmasWriteResult } from "@/lib/christmas/store";
import type { ChristmasPerson, ChristmasRecipient, GiftPurchase, Participation } from "@/lib/christmas/types";
import { ChristmasFormDialog } from "./ChristmasFormDialog";
import { field, fieldLabel, getPersonNames, getWriteError } from "./ui";

export type RecipientEdit =
  | { kind: "pledge" | "overrun"; row?: Participation }
  | { kind: "purchase"; purchase?: GiftPurchase }
  | { kind: "delivery" };

interface ChristmasRecipientEditorProps {
  edit: RecipientEdit;
  recipient: ChristmasRecipient;
  people: ChristmasPerson[];
  onUpdate: (recipient: ChristmasRecipient) => ChristmasWriteResult;
  onClose: () => void;
}

const moneyError = "Saisis un montant en euros avec deux décimales au maximum.";

function replaceParticipation(rows: Participation[], personId: string, cents: number): Participation[] {
  if (cents === 0) return rows.filter((row) => row.personId !== personId);
  return rows.some((row) => row.personId === personId)
    ? rows.map((row) => row.personId === personId ? { personId, cents } : row)
    : [...rows, { personId, cents }];
}

export function ChristmasRecipientEditor({ edit, recipient, people, onUpdate, onClose }: ChristmasRecipientEditorProps) {
  const names = getPersonNames(people);
  const title = {
    pledge: "Participation prévue",
    overrun: "Participation au dépassement",
    purchase: "Achat avancé",
    delivery: "Remettre le reste à offrir",
  }[edit.kind];
  const participationRows = edit.kind === "pledge" ? recipient.pledges : recipient.overrunShares;

  function submit(form: FormData): string | null {
    const personId = String(form.get("person") ?? "");
    const cents = parseEuroCents(String(form.get("amount") ?? ""));
    let updated = recipient;

    switch (edit.kind) {
      case "purchase": {
        const label = String(form.get("label") ?? "").trim();
        if (!label || !personId) return "Renseigne l’achat et la personne qui l’a payé.";
        if (cents === null || cents === 0) return "Saisis un montant supérieur à 0 € avec deux décimales au maximum.";
        const purchase = { id: edit.purchase?.id ?? createLocalId(), label, paidById: personId, cents };
        updated = {
          ...recipient,
          purchases: edit.purchase
            ? recipient.purchases.map((row) => row.id === purchase.id ? purchase : row)
            : [...recipient.purchases, purchase],
        };
        break;
      }
      case "pledge":
      case "overrun": {
        const participant = edit.row?.personId ?? personId;
        if (!participant) return "Choisis une personne.";
        if (cents === null) return moneyError;
        const shares = replaceParticipation(participationRows, participant, cents);
        updated = { ...recipient, [edit.kind === "pledge" ? "pledges" : "overrunShares"]: shares };
        break;
      }
      case "delivery": {
        const method = form.get("method");
        if ((method !== "envelope" && method !== "transfer") || !personId) return "Choisis un moyen de remise et une personne.";
        updated = { ...recipient, delivery: { method, paidById: personId } };
        break;
      }
    }

    const { remainderCents } = getRecipientTotals(updated);
    const result = onUpdate({
      ...updated,
      delivery: remainderCents > 0 ? updated.delivery : null,
    });
    return result === "saved" ? null : getWriteError(result);
  }

  let eligible = people;
  if (edit.kind === "delivery") {
    eligible = people.filter(({ id }) => id !== recipient.personId);
  } else if (edit.kind !== "purchase") {
    eligible = people.filter(({ id }) => !participationRows.some((row) => row.personId === id));
  }

  const defaultPerson = edit.kind === "purchase" ? edit.purchase?.paidById
    : edit.kind === "delivery" ? recipient.delivery?.paidById
    : edit.row?.personId;
  const amount = edit.kind === "purchase" ? edit.purchase?.cents : edit.kind === "delivery" ? undefined : edit.row?.cents;
  const fixedParticipant = (edit.kind === "pledge" || edit.kind === "overrun") && edit.row;

  return (
    <ChristmasFormDialog title={title} onClose={onClose} onSubmit={submit}>
      {edit.kind === "purchase" && (
        <label className={fieldLabel}>
          Libellé de l’achat
          <input className={field} name="label" defaultValue={edit.purchase?.label} required />
        </label>
      )}
      {fixedParticipant ? (
        <p className="wrap-anywhere text-sm font-medium">{names.get(fixedParticipant.personId)}</p>
      ) : (
        <label className={fieldLabel}>
          {edit.kind === "purchase" ? "Payé par" : edit.kind === "delivery" ? "Remis par" : "Personne"}
          <select className={field} name="person" defaultValue={defaultPerson ?? ""} required>
            <option value="" disabled>Choisir une personne</option>
            {eligible.map(({ id }) => <option key={id} value={id}>{names.get(id)}</option>)}
          </select>
        </label>
      )}
      {edit.kind === "delivery" ? (
        <label className={fieldLabel}>
          Moyen de remise
          <select className={field} name="method" defaultValue={recipient.delivery?.method ?? "envelope"}>
            <option value="envelope">Enveloppe</option>
            <option value="transfer">Virement</option>
          </select>
        </label>
      ) : (
        <label className={fieldLabel}>
          Montant en euros
          <input className={field} name="amount" inputMode="decimal" defaultValue={amount === undefined ? "" : String(amount / 100).replace(".", ",")} required />
          {fixedParticipant && <span className="mt-1 block text-xs font-normal text-budget-muted">Saisis 0 € pour retirer ce montant.</span>}
        </label>
      )}
    </ChristmasFormDialog>
  );
}
