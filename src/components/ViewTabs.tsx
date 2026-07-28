"use client";

export type View = "month" | "annual";

interface ViewTabsProps {
  view: View;
  onChange: (view: View) => void;
}

const TABS: { id: View; label: string }[] = [
  { id: "month", label: "Mois type" },
  { id: "annual", label: "Sur l'année" },
];

export function ViewTabs({ view, onChange }: ViewTabsProps) {
  return (
    <div className="inline-flex rounded-lg border border-slate-200 p-1 dark:border-slate-700">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={`rounded-md px-4 py-1.5 text-sm font-medium transition ${
            view === tab.id
              ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
              : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
