import { formatCurrency } from "../format";

export const MAX_EDITION_CENTS = 100_000_000_000_000;

export function parseEuroCents(input: string): number | null {
  const match = /^(\d+)(?:[,.](\d{1,2}))?$/.exec(input.trim());
  if (!match) return null;
  const cents = Number(match[1] + (match[2] ?? "").padEnd(2, "0"));
  return cents <= MAX_EDITION_CENTS ? cents : null;
}

export function formatGiftMoney(cents: number): string {
  return formatCurrency(cents / 100);
}
