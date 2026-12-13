"use client";

import { parseEuroCents } from "@/lib/christmas/money";
import { getRecipientTotals } from "@/lib/christmas/settlement";
import { createLocalId } from "@/lib/id";
import type { ChristmasWriteResult } from "@/lib/christmas/store";
import type { ChristmasPerson, ChristmasRecipient, GiftPurchase, Participation } from "@/lib/christmas/types";
import { ChristmasChoiceField } from "./ChristmasChoiceField";
import { ChristmasFormDialog } from "./ChristmasFormDialog";
import { ChristmasPurchasePayments } from "./ChristmasPurchasePayments";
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
    let updated = recipient;

    switch (edit.kind) {
      case "purchase": {
        const label = String(form.get("label") ?? "").trim();
        if (!label) return "Renseigne le libellé de l’achat.";
        const buyers = form.getAll("buyer").map(String);
        if (buyers.length === 0) return "Coche au moins une personne qui a payé.";
        const payments: Participation[] = [];
        for (const buyer of buyers) {
          const paid = parseEuroCents(String(form.get(`payment:${buyer}`) ?? ""));
          if (paid === null || paid === 0) {
            return `Saisis un montant supérieur à 0 € pour ${names.get(buyer)}, avec deux décimales au maximum.`;
          }
          payments.push({ personId: buyer, cents: paid });
        }
        const purchase = { id: edit.purchase?.id ?? createLocalId(), label, payments };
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
        const cents = parseEuroCents(String(form.get("amount") ?? ""));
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

  const options = eligible.map(({ id, name }) => ({ value: id, label: names.get(id) ?? name }));
  const defaultPerson = edit.kind === "delivery" ? recipient.delivery?.paidById
    : edit.kind === "purchase" ? undefined : edit.row?.personId;
  const amount = edit.kind === "pledge" || edit.kind === "overrun" ? edit.row?.cents : undefined;
  const fixedParticipant = (edit.kind === "pledge" || edit.kind === "overrun") && edit.row;

  return (
    <ChristmasFormDialog title={title} onClose={onClose} onSubmit={submit}>
      {edit.kind === "purchase" && (
        <label className={fieldLabel}>
          Libellé de l’achat
          <input className={field} name="label" defaultValue={edit.purchase?.label} required />
        </label>
      )}
      {edit.kind === "delivery" && (
        <ChristmasChoiceField
          name="method"
          label="Moyen de remise"
          options={[{ value: "envelope", label: "Enveloppe" }, { value: "transfer", label: "Virement" }]}
          defaultValue={recipient.delivery?.method}
          sideBySide
        />
      )}
      {edit.kind === "purchase" ? (
        <ChristmasPurchasePayments options={options} payments={edit.purchase?.payments ?? []} />
      ) : fixedParticipant ? (
        <p className="wrap-anywhere text-sm font-medium">{names.get(fixedParticipant.personId)}</p>
      ) : (
        <ChristmasChoiceField
          name="person"
          label={edit.kind === "delivery" ? "Remis par" : "Personne"}
          options={options}
          defaultValue={defaultPerson}
        />
      )}
      {(edit.kind === "pledge" || edit.kind === "overrun") && (
        <label className={fieldLabel}>
          Montant en euros
          <input className={field} name="amount" inputMode="decimal" defaultValue={amount === undefined ? "" : String(amount / 100).replace(".", ",")} required />
          {fixedParticipant && <span className="mt-1 block text-xs font-normal text-budget-muted">Saisis 0 € pour retirer ce montant.</span>}
        </label>
      )}
    </ChristmasFormDialog>
  );
}
