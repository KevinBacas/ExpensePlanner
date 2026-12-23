import { formatGiftMoney } from "@/lib/christmas/money";
import type { ChristmasSettlement as ChristmasSettlementResult } from "@/lib/christmas/settlement";
import type { ChristmasPerson } from "@/lib/christmas/types";
import { getPersonNames } from "./christmas/ui";

interface ChristmasSettlementProps {
  settlement: ChristmasSettlementResult;
  people: ChristmasPerson[];
}

export function ChristmasSettlement({ settlement, people }: ChristmasSettlementProps) {
  const names = getPersonNames(people);

  return (
    <section id="christmas-settlement" aria-labelledby="christmas-settlement-title" className="scroll-mt-4 rounded-2xl border border-budget-line bg-budget-surface p-4 sm:p-6">
      <h2 id="christmas-settlement-title" className="text-xl font-semibold tracking-tight">Bilan des règlements</h2>
      {settlement.status === "pending" ? (
        <div className="mt-4 rounded-xl bg-budget-alert p-4 text-sm">
          <p className="font-medium">Complète ces fiches pour calculer les remboursements.</p>
          <ul className="mt-2 list-disc space-y-1 ps-4 text-budget-muted">
            {settlement.issues.map((issue) => (
              <li key={JSON.stringify([issue.recipientId, issue.reason, issue.reason === "funding-anomaly" ? issue.kind : null])} className="wrap-anywhere">
                <span className="font-semibold text-budget-ink">{names.get(issue.recipientId)}</span>
                {" · "}
                {issue.reason === "funding-anomaly" ? "anomalie de financement à retirer" : issue.reason === "missing-delivery" ? "remise à organiser" : issue.remainingCents > 0
                  ? "dépassement à répartir"
                  : "compléments à retirer"}
                {" · "}{formatGiftMoney(issue.reason !== "unallocated-overrun" ? issue.cents : Math.abs(issue.remainingCents))}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <section className="min-w-0 rounded-xl bg-budget-subtle p-4">
            <h3 className="text-sm font-semibold">Virements entre proches</h3>
            {settlement.reimbursements.length === 0 ? (
              <p className="mt-3 text-sm text-budget-muted">Aucun remboursement entre proches.</p>
            ) : (
              <ul className="mt-2 divide-y divide-budget-line">
                {settlement.reimbursements.map(({ fromId, toId, cents }) => (
                  <li key={JSON.stringify([fromId, toId])} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                    <span className="min-w-0 wrap-anywhere">
                      {names.get(fromId)} <span aria-hidden="true">→</span><span className="sr-only">vers</span> {names.get(toId)}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums">{formatGiftMoney(cents)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="min-w-0 rounded-xl bg-budget-positive p-4">
            <h3 className="text-sm font-semibold">Sommes à offrir</h3>
            {settlement.payouts.length === 0 ? (
              <p className="mt-3 text-sm text-budget-muted">Aucun reste à remettre.</p>
            ) : (
              <ul className="mt-2 divide-y divide-budget-line">
                {settlement.payouts.map(({ recipientId, paidById, method, cents }) => (
                  <li key={recipientId} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0 wrap-anywhere">
                      <p className="font-medium">{names.get(recipientId)}</p>
                      <p className="mt-0.5 text-xs text-budget-muted">
                        {method === "envelope" ? "Enveloppe" : "Virement"} · {names.get(paidById)}
                      </p>
                    </div>
                    <span className="shrink-0 font-semibold tabular-nums">{formatGiftMoney(cents)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </section>
  );
}
