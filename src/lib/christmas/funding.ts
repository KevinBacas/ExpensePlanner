import type { ChristmasEdition, ChristmasRecipient } from "./types";

export type FundingKind = "pledge" | "overrun";
export interface FundingAnomaly { recipientId: string; kind: FundingKind; cents: number }
export const rowsFor = (r: ChristmasRecipient, kind: FundingKind) => kind === "pledge" ? r.pledges : r.overrunShares;

export function getFundingAnomalies(edition: ChristmasEdition): FundingAnomaly[] {
  return edition.recipients.flatMap(r => (["pledge", "overrun"] as const).flatMap(kind =>
    rowsFor(r, kind).filter(row => row.personId === r.personId).map(row => ({ recipientId: r.personId, kind, cents: row.cents }))));
}
