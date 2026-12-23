"use client";

import { useId, useState } from "react";
import { formatGiftMoney } from "@/lib/christmas/money";
import { getPurchaseTotal, getRecipientTotals } from "@/lib/christmas/settlement";
import { getEligiblePeople, getFundingAnomalies, type ChristmasCommand } from "@/lib/christmas/edition";
import type { ChristmasEdition } from "@/lib/christmas/types";
import type { ChristmasWriteResult } from "@/lib/christmas/store";
import type { ChristmasPerson, ChristmasRecipient } from "@/lib/christmas/types";
import { ChristmasFormDialog } from "./christmas/ChristmasFormDialog";
import { ChristmasRecipientEditor, type RecipientEdit } from "./christmas/ChristmasRecipientEditor";
import { getPersonNames, getWriteError, secondaryAction, textAction } from "./christmas/ui";

interface ChristmasRecipientCardProps {
  recipient: ChristmasRecipient;
  people: ChristmasPerson[];
  edition: ChristmasEdition;
  onCommand: (command: ChristmasCommand) => ChristmasWriteResult;
  onAddPerson: () => void;
}

export function ChristmasRecipientCard({ recipient, people, edition, onCommand, onAddPerson }: ChristmasRecipientCardProps) {
  const headingId = useId();
  const names = getPersonNames(people);
  const name = names.get(recipient.personId);
  const { plannedCents, spentCents, remainderCents, overrunCents } = getRecipientTotals(recipient);
  const [dialog, setDialog] = useState<RecipientEdit | { kind: "remove" } | { kind: "remove-anomaly"; fundingKind: "pledge" | "overrun" } | { kind: "remove-purchase"; purchaseId: string } | null>(null);
  const allocatedOverrun = recipient.overrunShares.reduce((sum, share) => sum + share.cents, 0);
  const unallocatedOverrun = overrunCents - allocatedOverrun;
  const delivery = recipient.delivery;
  const canChooseDelivery = getEligiblePeople(edition, "delivery", recipient.personId).length > 0;

  const anomalies = getFundingAnomalies(edition).filter(a => a.recipientId === recipient.personId);
  function removePurchase(purchaseId: string): string | null {
    const result = onCommand({ type: "remove-purchase", recipientId: recipient.personId, purchaseId });
    return result === "saved" ? null : getWriteError(result);
  }

  return (
    <article aria-labelledby={headingId} className="rounded-2xl border border-budget-line bg-budget-surface p-4 sm:p-6">
      <div className="flex items-start justify-between gap-2">
        <h3 id={headingId} className="wrap-anywhere pt-1.5 text-xl font-semibold tracking-tight">{name}</h3>
        <button type="button" className={`${textAction} shrink-0`} aria-label={`Retirer le destinataire ${name}`} onClick={() => setDialog({ kind: "remove" })}>Retirer</button>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <div className="min-w-0 rounded-xl bg-budget-subtle p-3">
          <dt className="text-sm text-budget-muted">Budget prévu</dt>
          <dd className="wrap-anywhere text-lg font-semibold tabular-nums">{formatGiftMoney(plannedCents)}</dd>
        </div>
        <div className="min-w-0 rounded-xl bg-budget-subtle p-3">
          <dt className="text-sm text-budget-muted">Achats avancés</dt>
          <dd className="wrap-anywhere text-lg font-semibold tabular-nums">{formatGiftMoney(spentCents)}</dd>
        </div>
        <div className={`col-span-2 min-w-0 rounded-xl p-3 sm:col-span-1 ${overrunCents > 0 ? "bg-budget-expense-tint" : "bg-budget-positive"}`}>
          <dt className="text-sm text-budget-muted">{overrunCents > 0 ? "Dépassement" : "Reste à offrir"}</dt>
          <dd className="wrap-anywhere text-lg font-semibold tabular-nums">{formatGiftMoney(overrunCents || remainderCents)}</dd>
        </div>
      </dl>
      <div className="mt-5 grid gap-5 md:grid-cols-2 md:gap-8">
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold">Participations prévues</h4>
            {getEligiblePeople(edition, "pledge", recipient.personId).length > 0 && (
              <button type="button" className={secondaryAction} onClick={() => setDialog({ kind: "pledge" })}>Ajouter une participation</button>
            )}
          </div>
          {recipient.pledges.length === 0 ? <p className="mt-2 text-sm text-budget-muted">Aucune participation prévue.</p> : (
            <ul className="mt-2 divide-y divide-budget-line">
              {recipient.pledges.map((row) => (
                <li key={row.personId}>
                  <button type="button" className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-budget-subtle" onClick={() => { if (row.personId !== recipient.personId) setDialog({ kind: "pledge", row }); }} disabled={row.personId === recipient.personId}>
                    <span className="min-w-0 wrap-anywhere">{names.get(row.personId)}</span>
                    <span className="shrink-0 font-semibold tabular-nums">{formatGiftMoney(row.cents)}</span>
                    <span className="sr-only">Modifier la participation</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold">Achats</h4>
            <button type="button" className={secondaryAction} onClick={() => setDialog({ kind: "purchase" })}>Ajouter un achat</button>
          </div>
          {recipient.purchases.length === 0 ? <p className="mt-2 text-sm text-budget-muted">Aucun achat saisi.</p> : (
            <ul className="mt-2 divide-y divide-budget-line">
              {recipient.purchases.map((purchase) => (
                <li key={purchase.id} className="flex items-center gap-1">
                  <button type="button" className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-budget-subtle" onClick={() => setDialog({ kind: "purchase", purchase })}>
                    <span className="min-w-0 wrap-anywhere">
                      <span className="block font-medium">{purchase.label}</span>
                      {purchase.payments.length === 1 ? (
                        <span className="block text-xs text-budget-muted">Avancé par {names.get(purchase.payments[0].personId)}</span>
                      ) : purchase.payments.map(({ personId, cents }) => (
                        <span key={personId} className="block text-xs text-budget-muted">{names.get(personId)} · {formatGiftMoney(cents)}</span>
                      ))}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums">{formatGiftMoney(getPurchaseTotal(purchase))}</span>
                    <span className="sr-only">Modifier l’achat</span>
                  </button>
                  <button type="button" className={textAction} aria-label={`Retirer l’achat ${purchase.label}`} onClick={() => setDialog({ kind: "remove-purchase", purchaseId: purchase.id })}>Retirer</button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      {remainderCents > 0 && (
        <section className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-budget-line pt-4">
          <div className="min-w-0 wrap-anywhere">
            <h4 className="text-sm font-semibold">Somme à remettre à {name}</h4>
            <p className="mt-1 text-sm text-budget-muted">
              {delivery
                ? `${delivery.method === "envelope" ? "Enveloppe" : "Virement"} · remis par ${names.get(delivery.paidById)}`
                : canChooseDelivery ? "Choisis qui remettra l’argent et par quel moyen."
                : "Ajoute une autre personne pour organiser la remise."}
            </p>
          </div>
          <button type="button" className={secondaryAction} onClick={() => {
            if (canChooseDelivery) setDialog({ kind: "delivery" });
            else onAddPerson();
          }}>
            {delivery ? "Modifier la remise" : canChooseDelivery ? "Choisir la remise" : "Ajouter une personne"}
          </button>
        </section>
      )}
      {(overrunCents > 0 || allocatedOverrun > 0) && (
        <section className="mt-5 border-t border-budget-line pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-semibold">{overrunCents > 0 ? "Prise en charge du dépassement" : "Compléments à revoir"}</h4>
              <p className="mt-1 text-sm text-budget-muted">
                {unallocatedOverrun === 0 ? "Dépassement réparti." : unallocatedOverrun > 0
                  ? `${formatGiftMoney(unallocatedOverrun)} à répartir.`
                  : `${formatGiftMoney(-unallocatedOverrun)} à retirer des compléments.`}
              </p>
            </div>
            {overrunCents > 0 && getEligiblePeople(edition, "overrun", recipient.personId).length > 0 && (
              <button type="button" className={secondaryAction} onClick={() => setDialog({ kind: "overrun" })}>Ajouter un complément</button>
            )}
          </div>
          <ul className="mt-2 divide-y divide-budget-line">
            {recipient.overrunShares.map((row) => (
              <li key={row.personId}>
                <button type="button" className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-sm hover:bg-budget-subtle" onClick={() => { if (row.personId !== recipient.personId) setDialog({ kind: "overrun", row }); }} disabled={row.personId === recipient.personId}>
                  <span className="min-w-0 wrap-anywhere">{names.get(row.personId)}</span>
                  <span className="shrink-0 font-semibold tabular-nums">{formatGiftMoney(row.cents)}</span>
                  <span className="sr-only">Modifier le complément</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {anomalies.length > 0 && (
        <section className="mt-4 rounded-xl bg-budget-alert p-4 text-sm">
          <h4 className="font-semibold">Anomalies de financement</h4>
          <p className="mt-1">Ce destinataire finance son propre cadeau. Retire chaque ligne pour préparer le bilan.</p>
          {anomalies.map(a => <div key={a.kind} className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <span>{a.kind === "pledge" ? "Participation prévue" : "Complément"} · {formatGiftMoney(a.cents)}</span>
            <button type="button" className={textAction} onClick={() => setDialog({ kind: "remove-anomaly", fundingKind: a.kind })}>
              {a.kind === "pledge" ? "Retirer la participation historique" : "Retirer le complément historique"}
            </button>
          </div>)}
        </section>
      )}
      {dialog?.kind === "remove-anomaly" ? (
        <ChristmasFormDialog title="Retirer cette anomalie ?" destructive submitLabel="Retirer la ligne" onClose={() => setDialog(null)}
          onSubmit={() => {
            const result = onCommand({ type: "remove-anomaly", recipientId: recipient.personId, kind: dialog.fundingKind });
            return result === "saved" ? null : getWriteError(result);
          }}>
          <p className="text-sm">Cette ligne historique sera retirée de la fiche.</p>
        </ChristmasFormDialog>
      ) : dialog?.kind === "remove" ? (
        <ChristmasFormDialog
          title="Retirer ce destinataire ?"
          destructive
          submitLabel="Retirer la fiche"
          onClose={() => setDialog(null)}
          onSubmit={() => {
            const result = onCommand({ type: "remove-recipient", recipientId: recipient.personId });
            return result === "saved" ? null : getWriteError(result);
          }}
        >
          <p className="wrap-anywhere text-sm text-budget-muted">La fiche de {name}, ses participations et ses achats seront retirés de cette édition.</p>
        </ChristmasFormDialog>
      ) : dialog?.kind === "remove-purchase" ? (
        <ChristmasFormDialog
          title="Retirer cet achat ?"
          destructive
          submitLabel="Retirer l’achat"
          onClose={() => setDialog(null)}
          onSubmit={() => removePurchase(dialog.purchaseId)}
        >
          <p className="wrap-anywhere text-sm text-budget-muted">{recipient.purchases.find(({ id }) => id === dialog.purchaseId)?.label} sera retiré de cette fiche.</p>
        </ChristmasFormDialog>
      ) : dialog && (
        <ChristmasRecipientEditor edit={dialog} recipient={recipient} edition={edition} onCommand={onCommand} onClose={() => setDialog(null)} />
      )}
    </article>
  );
}
