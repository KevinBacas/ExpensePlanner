import type { Ref } from "react";

export type View = "month" | "annual";

interface ViewTabsProps {
  view: View;
  onChange: (view: View) => void;
  monthButton: Ref<HTMLButtonElement>;
}

const VIEWS: { id: View; label: string }[] = [
  { id: "month", label: "Mois type" },
  { id: "annual", label: "Année" },
];

export function ViewTabs({ view, onChange, monthButton }: ViewTabsProps) {
  return (
    <div role="group" aria-label="Période du budget" className="grid w-full grid-cols-[repeat(auto-fit,minmax(min(100%,7rem),1fr))] gap-1 rounded-xl border border-budget-line bg-budget-subtle p-1 sm:max-w-sm sm:grid-cols-2">
      {VIEWS.map(({ id, label }) => (
        <button
          key={id}
          ref={id === "month" ? monthButton : undefined}
          type="button"
          aria-pressed={view === id}
          onClick={() => onChange(id)}
          className="min-h-11 rounded-lg px-2 text-sm font-semibold text-budget-muted hover:text-budget-ink aria-pressed:bg-budget-accent aria-pressed:text-budget-on-accent aria-pressed:shadow-xs"
        >
          {label}
        </button>
      ))}
    </div>
  );
}
