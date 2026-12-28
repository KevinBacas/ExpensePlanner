"use client";

import { useEffect, useRef, useState } from "react";
import { formatGiftMoney } from "@/lib/christmas/money";
import { getPurchaseTotal, getRecipientTotals, type SettlementIssue } from "@/lib/christmas/settlement";
import { getEligiblePeople, getFundingAnomalies, type ChristmasCommand } from "@/lib/christmas/edition";
import type { ChristmasEdition } from "@/lib/christmas/types";
import type { ChristmasWriteResult } from "@/lib/christmas/store";
import type { ChristmasPerson, ChristmasRecipient } from "@/lib/christmas/types";
import { BudgetIcon } from "./BudgetIcon";
import { ChristmasFormDialog } from "./christmas/ChristmasFormDialog";
import { ChristmasRecipientEditor, type RecipientEdit } from "./christmas/ChristmasRecipientEditor";
import { getPersonNames, getWriteError, secondaryAction, textAction } from "./christmas/ui";

const totalClass = "flex min-w-0 flex-wrap items-baseline justify-between gap-x-2 rounded-xl bg-budget-subtle p-3 @min-[16.5rem]:block";

interface ChristmasRecipientCardProps {
  headingId: string;
  recipient: ChristmasRecipient;
  people: ChristmasPerson[];
  edition: ChristmasEdition;
  onCommand: (command: ChristmasCommand, expectedEdition?: ChristmasEdition) => Promise<ChristmasWriteResult>;
  onAddPerson: () => void;
  resolution?: SettlementIssue | null;
  onReturnToSettlement?: () => void;
}

export function ChristmasRecipientCard({ headingId, recipient, people, edition, onCommand, onAddPerson, resolution, onReturnToSettlement }: ChristmasRecipientCardProps) {
  const card = useRef<HTMLElement>(null);
  const [openedEdition, setOpenedEdition] = useState(edition);
  function openDialog(next: NonNullable<typeof dialog>) {
    setOpenedEdition(edition);
    setDialog(next);
  }
  const names = getPersonNames(people);
  const name = names.get(recipient.personId);
  const { plannedCents, spentCents, remainderCents, overrunCents } = getRecipientTotals(recipient);
  const hasOverrun = overrunCents > 0;
  const [dialog, setDialog] = useState<RecipientEdit | { kind: "remove" } | { kind: "remove-anomaly"; fundingKind: "pledge" | "overrun" } | { kind: "remove-purchase"; purchaseId: string } | null>(null);
  const allocatedOverrun = recipient.overrunShares.reduce((sum, share) => sum + share.cents, 0);
  const unallocatedOverrun = overrunCents - allocatedOverrun;
  const delivery = recipient.delivery;
  const canChooseDelivery = getEligiblePeople(edition, "delivery", recipient.personId).length > 0;

  const anomalies = getFundingAnomalies(edition).filter(a => a.recipientId === recipient.personId);
  useEffect(() => {
    if (!resolution) return;
    const frame = requestAnimationFrame(() => {
      const target = card.current?.querySelector<HTMLElement>("[data-resolution-target]");
      if (!document.querySelector("dialog[open]")) target?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [resolution, people.length]);

  const canAddOverrun = getEligiblePeople(edition, "overrun", recipient.personId).length > 0;
  const needsPerson = people.length < 2 && unallocatedOverrun > 0;
  const resolvingOverrun = resolution?.reason === "unallocated-overrun" && unallocatedOverrun !== 0;
  const allocating = resolvingOverrun && unallocatedOverrun > 0;
  const adjustExisting = resolvingOverrun && !needsPerson && (!allocating || !canAddOverrun);
  const resolveOverrunRow = adjustExisting
    ? recipient.overrunShares.find(row => row.personId !== recipient.personId)?.personId : undefined;
  const resolveHistorical = adjustExisting && !resolveOverrunRow;

  function commandFromDialog(command: ChristmasCommand) {
    return onCommand(command, openedEdition);
  }

  async function removePurchase(purchaseId: string) {
    const result = await commandFromDialog({ type: "remove-purchase", recipientId: recipient.personId, purchaseId });
    return result === "saved" ? null : getWriteError(result);
  }

  return (
    <article ref={card} aria-labelledby={headingId} className="@container min-w-0 rounded-2xl border border-budget-line bg-budget-surface p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 id={headingId} tabIndex={-1} className="scroll-mt-8 wrap-anywhere pt-1.5 text-xl font-semibold tracking-tight">{name}</h3>
        <button type="button" className={`${textAction} shrink-0`} aria-label={`Retirer le destinataire ${name}`} onClick={() => openDialog({ kind: "remove" })}>Retirer</button>
      </div>
      <dl className="mt-3 grid gap-2 @min-[16.5rem]:grid-cols-2 @min-[27rem]:grid-cols-3">
        <div className={totalClass}>
          <dt className="text-sm text-budget-muted">Budget prévu</dt>
          <dd className="wrap-anywhere text-lg font-semibold tabular-nums">{formatGiftMoney(plannedCents)}</dd>
        </div>
        <div className={totalClass}>
          <dt className="text-sm text-budget-muted">Achats avancés</dt>
          <dd className="wrap-anywhere text-lg font-semibold tabular-nums">{formatGiftMoney(spentCents)}</dd>
        </div>
        <div className={`col-span-full flex min-w-0 flex-wrap items-baseline justify-between gap-x-2 rounded-xl p-3 @min-[27rem]:col-auto @min-[27rem]:block ${hasOverrun ? "bg-budget-alert text-budget-danger" : "bg-budget-positive"}`}>
          {hasOverrun
            ? <dt className="text-sm">Dépassement</dt>
            : <dt className="text-sm text-budget-muted">Reste à offrir</dt>}
          <dd className="wrap-anywhere text-lg font-semibold tabular-nums">{formatGiftMoney(hasOverrun ? overrunCents : remainderCents)}</dd>
        </div>
      </dl>
      <div className="mt-5 grid gap-5 md:grid-cols-2 md:gap-8">
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold">Participations prévues</h4>
            {getEligiblePeople(edition, "pledge", recipient.personId).length > 0 && (
              <button type="button" className={secondaryAction} aria-label={`Ajouter une participation pour ${name}`} onClick={() => openDialog({ kind: "pledge" })}>Ajouter une participation</button>
            )}
          </div>
          {recipient.pledges.length === 0 ? <p className="mt-2 text-sm text-budget-muted">Aucune participation prévue.</p> : (
            <ul className="mt-2 divide-y divide-budget-line">
              {recipient.pledges.map((row) => (
                <li key={row.personId}>
                  <button type="button" aria-label={`Modifier la participation de ${names.get(row.personId)} pour ${name}, ${formatGiftMoney(row.cents)}`} className="flex min-h-11 w-full flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-sm hover:bg-budget-subtle" onClick={() => { if (row.personId !== recipient.personId) openDialog({ kind: "pledge", row }); }} disabled={row.personId === recipient.personId}>
                    <span className="min-w-0 wrap-anywhere">{names.get(row.personId)}</span>
                    <span className="wrap-anywhere font-semibold tabular-nums">{formatGiftMoney(row.cents)}</span>
                    {row.personId !== recipient.personId && <BudgetIcon name="edit" className="size-4 shrink-0 text-budget-muted" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold">Achats</h4>
            <button type="button" className={secondaryAction} aria-label={`Ajouter un achat pour ${name}`} onClick={() => openDialog({ kind: "purchase" })}>Ajouter un achat</button>
          </div>
          {recipient.purchases.length === 0 ? <p className="mt-2 text-sm text-budget-muted">Aucun achat saisi.</p> : (
            <ul className="mt-2 divide-y divide-budget-line">
              {recipient.purchases.map((purchase) => (
                <li key={purchase.id} className="flex flex-wrap items-center gap-1">
                  <button type="button" aria-label={`Modifier l’achat ${purchase.label} pour ${name}, ${formatGiftMoney(getPurchaseTotal(purchase))}`} className="flex min-h-11 min-w-0 grow basis-48 flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-sm hover:bg-budget-subtle" onClick={() => openDialog({ kind: "purchase", purchase })}>
                    <span className="min-w-0 wrap-anywhere">
                      <span className="block font-medium">{purchase.label}</span>
                      {purchase.payments.length === 1 ? (
                        <span className="block text-xs text-budget-muted">Avancé par {names.get(purchase.payments[0].personId)}</span>
                      ) : purchase.payments.map(({ personId, cents }) => (
                        <span key={personId} className="block text-xs text-budget-muted">{names.get(personId)} · {formatGiftMoney(cents)}</span>
                      ))}
                    </span>
                    <span className="wrap-anywhere font-semibold tabular-nums">{formatGiftMoney(getPurchaseTotal(purchase))}</span>
                    <BudgetIcon name="edit" className="size-4 shrink-0 text-budget-muted" />
                  </button>
                  <button type="button" className={`ms-auto ${textAction}`} aria-label={`Retirer l’achat ${purchase.label} pour ${name}`} onClick={() => openDialog({ kind: "remove-purchase", purchaseId: purchase.id })}>Retirer</button>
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
          <button type="button" data-resolution-target={resolution?.reason === "missing-delivery" ? true : undefined}
            aria-label={`${delivery ? "Modifier la remise" : canChooseDelivery ? "Organiser la remise" : "Ajouter une personne"} pour ${name}`}
            className={secondaryAction} onClick={() => {
            if (canChooseDelivery) openDialog({ kind: "delivery" });
            else onAddPerson();
          }}>
            {delivery ? "Modifier la remise" : canChooseDelivery ? "Organiser la remise" : "Ajouter une personne"}
          </button>
        </section>
      )}
      {(hasOverrun || allocatedOverrun > 0) && (
        <section className="mt-5 border-t border-budget-line pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-semibold">{hasOverrun ? "Prise en charge du dépassement" : "Compléments à revoir"}</h4>
              <p className="mt-1 text-sm text-budget-muted">
                {unallocatedOverrun === 0 ? "Dépassement réparti." : unallocatedOverrun > 0
                  ? `${formatGiftMoney(unallocatedOverrun)} à répartir.`
                  : `${formatGiftMoney(-unallocatedOverrun)} à retirer des compléments.`}
              </p>
            </div>
            {hasOverrun && canAddOverrun && (
              <button type="button" data-resolution-target={allocating ? true : undefined}
                aria-label={allocating
                  ? `Répartir ${formatGiftMoney(unallocatedOverrun)} pour ${name}` : `Ajouter un complément pour ${name}`} className={secondaryAction}
                onClick={() => openDialog({ kind: "overrun" })}>{allocating
                  ? `Répartir ${formatGiftMoney(unallocatedOverrun)}` : "Ajouter un complément"}</button>
            )}
            {needsPerson && (
              <button type="button" data-resolution-target={allocating || undefined} aria-label={`Ajouter une personne pour ${name}`} className={secondaryAction} onClick={onAddPerson}>Ajouter une personne</button>
            )}
          </div>
          <ul className="mt-2 divide-y divide-budget-line">
            {recipient.overrunShares.map((row) => (
              <li key={row.personId}>
                <button type="button" data-resolution-target={resolution?.reason === "unallocated-overrun" && resolveOverrunRow === row.personId ? true : undefined}
                  aria-label={`Modifier le complément de ${names.get(row.personId)} pour ${name}, ${formatGiftMoney(row.cents)}`}
                  className="flex min-h-11 w-full flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-sm hover:bg-budget-subtle" onClick={() => { if (row.personId !== recipient.personId) openDialog({ kind: "overrun", row }); }} disabled={row.personId === recipient.personId}>
                  <span className="min-w-0 wrap-anywhere">{names.get(row.personId)}</span>
                  <span className="wrap-anywhere font-semibold tabular-nums">{formatGiftMoney(row.cents)}</span>
                  {row.personId !== recipient.personId && <BudgetIcon name="edit" className="size-4 shrink-0 text-budget-muted" />}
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
            <button type="button" data-resolution-target={(resolution?.reason === "funding-anomaly" && resolution.kind === a.kind) || (resolveHistorical && a.kind === "overrun") || undefined}
              aria-label={`Retirer ${a.kind === "pledge" ? "la participation historique" : "le complément historique"} pour ${name}`}
              className={textAction} onClick={() => openDialog({ kind: "remove-anomaly", fundingKind: a.kind })}>
              {a.kind === "pledge" ? "Retirer la participation historique" : "Retirer le complément historique"}
            </button>
          </div>)}
        </section>
      )}
      {resolution && onReturnToSettlement
        ? <button type="button" className={`mt-3 underline underline-offset-4 ${textAction}`} onClick={onReturnToSettlement}>Retour au bilan</button>
        : edition.recipients.length > 1 && <a className={`mt-3 underline underline-offset-4 ${textAction}`} href="#christmas-recipients">Retour aux destinataires</a>}
      {dialog?.kind === "remove-anomaly" ? (
        <ChristmasFormDialog title="Retirer cette anomalie ?" destructive submitLabel="Retirer la ligne" onClose={() => setDialog(null)}
          onSubmit={async () => {
            const result = await commandFromDialog({ type: "remove-anomaly", recipientId: recipient.personId, kind: dialog.fundingKind });
            return result === "saved" ? null : getWriteError(result);
          }}>
          <p className="text-sm">Cette ligne historique sera retirée de la fiche.</p>
        </ChristmasFormDialog>
      ) : dialog?.kind === "remove" ? (
        <ChristmasFormDialog
          title="Retirer ce destinataire ?"
          focusAfterSave="christmas-recipients"
          destructive
          submitLabel="Retirer la fiche"
          onClose={() => setDialog(null)}
          onSubmit={async () => {
            const result = await commandFromDialog({ type: "remove-recipient", recipientId: recipient.personId });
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
        <ChristmasRecipientEditor edit={dialog} recipient={recipient} edition={edition} onCommand={commandFromDialog} onClose={() => setDialog(null)} />
      )}
    </article>
  );
}
