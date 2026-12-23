"use client";

import { useState } from "react";
import { parseEuroCents } from "@/lib/christmas/money";
import { getEligiblePeople, type ChristmasCommand } from "@/lib/christmas/edition";
import { createLocalId } from "@/lib/id";
import type { ChristmasWriteResult } from "@/lib/christmas/store";
import type { ChristmasEdition, ChristmasRecipient, GiftPurchase, Participation } from "@/lib/christmas/types";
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
  edition: ChristmasEdition;
  onCommand: (command: ChristmasCommand) => ChristmasWriteResult;
  onClose: () => void;
}

const moneyError = "Saisis un montant en euros avec deux décimales au maximum.";

export function ChristmasRecipientEditor({ edit, recipient, edition, onCommand, onClose }: ChristmasRecipientEditorProps) {
  const [errorBuyer, setErrorBuyer] = useState<{ id: string } | null>(null);
  const people = edition.people;
  const names = getPersonNames(people);
  const title = {
    pledge: "Participation prévue pour",
    overrun: "Complément pour",
    purchase: "Achat pour",
    delivery: "Remise du reste à offrir à",
  }[edit.kind] + " " + names.get(recipient.personId);

  function submit(form: FormData): string | null {
    const personId = String(form.get("person") ?? "");
    let command: ChristmasCommand;
    const recipientId = recipient.personId;

    if (form.get("action") === "remove" && (edit.kind === "pledge" || edit.kind === "overrun") && edit.row) {
      const result = onCommand({ type: edit.kind === "pledge" ? "set-pledge" : "set-overrun",
        recipientId, personId: edit.row.personId, cents: 0 });
      return result === "saved" ? null : getWriteError(result);
    }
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
            setErrorBuyer({ id: buyer });
            return "Corrige le montant indiqué avant d’enregistrer.";
          }
          payments.push({ personId: buyer, cents: paid });
        }
        const purchase = { id: edit.purchase?.id ?? createLocalId(), label, payments };
        command = { type: "set-purchase", recipientId, purchase, existing: !!edit.purchase };
        break;
      }
      case "pledge":
      case "overrun": {
        const participant = edit.row?.personId ?? personId;
        if (!participant) return "Choisis une personne.";
        const cents = parseEuroCents(String(form.get("amount") ?? ""));
        if (cents === null) return moneyError;
        command = { type: edit.kind === "pledge" ? "set-pledge" : "set-overrun", recipientId, personId: participant, cents };
        break;
      }
      case "delivery": {
        const method = form.get("method");
        if ((method !== "envelope" && method !== "transfer") || !personId) return "Choisis un moyen de remise et une personne.";
        command = { type: "set-delivery", recipientId, delivery: { method, paidById: personId } };
        break;
      }
    }

    const result = onCommand(command);
    return result === "saved" ? null : getWriteError(result);
  }

  const eligible = edit.kind === "purchase" ? getEligiblePeople(edition, "buyer", recipient.personId)
    : getEligiblePeople(edition, edit.kind, recipient.personId);
  const options = eligible.map(({ id, name }) => ({ value: id, label: names.get(id) ?? name }));
  const defaultPerson = edit.kind === "delivery" ? recipient.delivery?.paidById
    : edit.kind === "purchase" ? undefined : edit.row?.personId;
  const amount = edit.kind === "pledge" || edit.kind === "overrun" ? edit.row?.cents : undefined;
  const fixedParticipant = (edit.kind === "pledge" || edit.kind === "overrun") && edit.row;

  return (
    <ChristmasFormDialog title={title} onClose={onClose} onSubmit={submit}
      removeLabel={fixedParticipant ? edit.kind === "pledge" ? "Retirer la participation" : "Retirer le complément" : undefined}>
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
        <ChristmasPurchasePayments options={options} payments={edit.purchase?.payments ?? []} errorBuyer={errorBuyer} />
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
