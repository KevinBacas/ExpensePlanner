import {
  FREQUENCY_LABELS,
  TYPE_LABELS,
  TYPE_PLURAL_LABELS,
} from "./constants";
import { annualAmount, formatCurrency, monthlyAverageAmount } from "./format";
import type { Entry, EntryType, Summary } from "./types";

export type MarkdownView = "month" | "annual";

interface MarkdownExportOptions {
  entries: Entry[];
  view: MarkdownView;
  monthlySummary: Summary;
  annualSummary: Summary;
}

const SECTION_ORDER: EntryType[] = ["income", "expense", "saving"];

function escapeMarkdown(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

function summaryRows(label: string, summary: Summary): string {
  return [
    `### ${label}`,
    "",
    "| Indicateur | Montant |",
    "| --- | ---: |",
    `| Revenus | ${formatCurrency(summary.income)} |`,
    `| Dépenses | ${formatCurrency(summary.expense)} |`,
    `| Mis de côté | ${formatCurrency(summary.saving)} |`,
    `| Reste | ${formatCurrency(summary.remaining)} |`,
  ].join("\n");
}

function buildEntryRows(entries: Entry[]): string[] {
  return SECTION_ORDER.flatMap((type) =>
    entries
      .filter((entry) => entry.type === type)
      .sort((a, b) => a.createdAt - b.createdAt)
      .map((entry) => {
        const label = entry.label || entry.category;
        return `| ${TYPE_LABELS[type]} | ${escapeMarkdown(entry.category)} | ${escapeMarkdown(label)} | ${FREQUENCY_LABELS[entry.frequency]} | ${formatCurrency(entry.amount)} | ${formatCurrency(monthlyAverageAmount(entry))} | ${formatCurrency(annualAmount(entry))} |`;
      }),
  );
}

function buildCategoryRows(entries: Entry[]): string[] {
  const totals = new Map<string, { type: EntryType; amount: number }>();

  for (const entry of entries) {
    const key = `${entry.type}:${entry.category}`;
    const current = totals.get(key);
    totals.set(key, {
      type: entry.type,
      amount: (current?.amount ?? 0) + annualAmount(entry),
    });
  }

  return SECTION_ORDER.flatMap((type) =>
    Array.from(totals.entries())
      .filter(([, total]) => total.type === type)
      .sort(([, a], [, b]) => b.amount - a.amount)
      .map(([key, total]) => {
        const category = key.slice(type.length + 1);
        return `| ${TYPE_PLURAL_LABELS[type]} | ${escapeMarkdown(category)} | ${formatCurrency(total.amount)} |`;
      }),
  );
}

export function buildBudgetMarkdown({
  entries,
  view,
  monthlySummary,
  annualSummary,
}: MarkdownExportOptions): string {
  const viewLabel = view === "month" ? "Mois type" : "Projection annuelle";
  const entryRows = buildEntryRows(entries);
  const categoryRows = buildCategoryRows(entries);

  return [
    `# Mon budget type — ${viewLabel}`,
    "",
    "Données exportées depuis l’application de budget.",
    "",
    "## Résumé",
    "",
    summaryRows("Moyenne mensuelle", monthlySummary),
    "",
    summaryRows("Projection annuelle", annualSummary),
    "",
    "## Entrées détaillées",
    "",
    "| Type | Catégorie | Libellé | Fréquence | Montant par occurrence | Moyenne mensuelle | Total annuel |",
    "| --- | --- | --- | --- | ---: | ---: | ---: |",
    ...(entryRows.length > 0 ? entryRows : ["| — | — | Aucune entrée | — | — | — | — |"]),
    "",
    "## Répartition annuelle par catégorie",
    "",
    "| Type | Catégorie | Total annuel |",
    "| --- | --- | ---: |",
    ...(categoryRows.length > 0 ? categoryRows : ["| — | Aucune catégorie | — |"]),
    "",
  ].join("\n");
}
