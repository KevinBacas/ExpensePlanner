"use client";

import { buildBudgetMarkdown, type MarkdownView } from "@/lib/markdown";
import { downloadTextFile } from "@/lib/download";
import { BudgetIcon } from "./BudgetIcon";
import type { Entry, Summary } from "@/lib/types";

interface ExportMarkdownButtonProps {
  className: string;
  entries: Entry[];
  view: MarkdownView;
  monthlySummary: Summary;
  annualSummary: Summary;
}

export function ExportMarkdownButton({
  className,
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
      className={className}
    >
      <BudgetIcon name="list" className="size-4 shrink-0" />
      <span>Exporter un résumé (.md)</span>
    </button>
  );
}
