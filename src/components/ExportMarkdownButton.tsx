"use client";

import { buildBudgetMarkdown, type MarkdownView } from "@/lib/markdown";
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
      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-slate-400 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-100"
    >
      Exporter en Markdown
    </button>
  );
}
