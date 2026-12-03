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
    <div role="group" aria-label="Période du budget" className="grid w-full grid-cols-2 gap-1 rounded-xl border border-budget-line bg-budget-subtle p-1 sm:w-auto sm:shrink-0">
      {VIEWS.map(({ id, label }) => (
        <button
          key={id}
          ref={id === "month" ? monthButton : undefined}
          type="button"
          aria-pressed={view === id}
          onClick={() => onChange(id)}
          className="min-h-11 rounded-lg px-4 text-sm font-semibold text-budget-muted hover:text-budget-ink aria-pressed:bg-budget-accent aria-pressed:text-budget-on-accent aria-pressed:shadow-xs"
        >
          {label}
        </button>
      ))}
    </div>
  );
}
