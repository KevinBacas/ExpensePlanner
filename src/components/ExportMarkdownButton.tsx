"use client";

import { buildBudgetMarkdown, type MarkdownView } from "@/lib/markdown";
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
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `budget-${view === "month" ? "mensuel" : "annuel"}.md`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  return (
    <button
      type="button"
      onClick={handleExport}
      aria-label="Exporter en Markdown"
      className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2.5 text-sm font-medium text-budget-muted hover:bg-budget-subtle hover:text-budget-ink sm:px-3"
    >
      <BudgetIcon name="download" className="size-4" />
      Exporter
    </button>
  );
}
