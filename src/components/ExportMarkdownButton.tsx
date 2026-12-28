"use client";

import { buildBudgetMarkdown, type MarkdownView } from "@/lib/markdown";
import { downloadTextFile } from "@/lib/download";
import { BudgetIcon } from "@/components/BudgetIcon";
import type { BudgetProjection } from "@/lib/summary";

interface ExportMarkdownButtonProps {
  className: string;
  projection: BudgetProjection;
  view: MarkdownView;
}

export function ExportMarkdownButton({
  className,
  projection,
  view,
}: ExportMarkdownButtonProps) {
  function handleExport() {
    const markdown = buildBudgetMarkdown(projection, view);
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
