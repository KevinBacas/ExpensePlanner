import {
  FREQUENCY_LABELS,
  TYPE_LABELS,
  TYPE_PLURAL_LABELS,
} from "./constants";
import { annualAmount, monthlyAverageAmount } from "./budget-entry";
import { formatCurrency } from "./format";
import type { BudgetProjection } from "./summary";
import type { Entry, EntryType, Summary } from "./types";

export type MarkdownView = "month" | "annual";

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

function buildCategoryRows(totals: BudgetProjection["annualCategoryTotals"]): string[] {
  return SECTION_ORDER.flatMap((type) =>
    totals[type].map(({ category, amount }) =>
      `| ${TYPE_PLURAL_LABELS[type]} | ${escapeMarkdown(category)} | ${formatCurrency(amount)} |`,
    ),
  );
}

export function buildBudgetMarkdown(projection: BudgetProjection, view: MarkdownView): string {
  const { entries, monthlySummary, annualSummary, annualCategoryTotals } = projection;
  const viewLabel = view === "month" ? "Mois type" : "Projection annuelle";
  const entryRows = buildEntryRows(entries);
  const categoryRows = buildCategoryRows(annualCategoryTotals);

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
