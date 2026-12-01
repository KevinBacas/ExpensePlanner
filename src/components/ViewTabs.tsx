export type View = "month" | "annual";

interface ViewTabsProps {
  view: View;
  onChange: (view: View) => void;
}

const VIEWS: { id: View; label: string }[] = [
  { id: "month", label: "Mois type" },
  { id: "annual", label: "Année" },
];

export function ViewTabs({ view, onChange }: ViewTabsProps) {
  return (
    <div role="group" aria-label="Période du budget" className="inline-flex shrink-0 gap-1 rounded-xl border border-budget-line bg-budget-subtle p-1">
      {VIEWS.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={view === id}
          onClick={() => onChange(id)}
          className="min-h-10 rounded-lg px-4 text-sm font-semibold text-budget-muted hover:text-budget-ink aria-pressed:bg-budget-surface aria-pressed:text-budget-ink aria-pressed:shadow-xs"
        >
          {label}
        </button>
      ))}
    </div>
  );
}
