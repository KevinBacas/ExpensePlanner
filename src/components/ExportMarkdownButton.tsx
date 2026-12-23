"use client";

import { buildBudgetMarkdown, type MarkdownView } from "@/lib/markdown";
import { downloadTextFile } from "@/lib/download";
import { BudgetIcon } from "./BudgetIcon";
import type { Entry, Summary } from "@/lib/types";

interface ExportMarkdownButtonProps {
  entries: Entry[];
  view: MarkdownView;
  monthlySummary: Summary;
  annualSummary: Summary;
}

export function ExportMarkdownButton({
  entries,
  view,
  monthlySummary,
  annualSummary,
}: ExportMarkdownButtonProps) {
  function handleExport() {
    const markdown = buildBudgetMarkdown({
      entries,
      view,
      monthlySummary,
      annualSummary,
    });
    downloadTextFile(
      markdown,
      "text/markdown;charset=utf-8",
      `budget-${view === "month" ? "mensuel" : "annuel"}.md`,
    );
  }

  return (
    <button
      type="button"
      onClick={handleExport}
      aria-label="Exporter un résumé (.md) en Markdown"
      className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2.5 text-sm font-medium text-budget-muted hover:bg-budget-subtle hover:text-budget-ink sm:px-3"
    >
      <BudgetIcon name="download" className="size-4" />
      Exporter un résumé (.md)
    </button>
  );
}
