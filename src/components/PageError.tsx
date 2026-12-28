import type { ReactNode } from "react";

export const recoveryAction = "inline-flex min-h-11 items-center rounded-xl bg-budget-accent px-4 text-sm font-semibold text-budget-on-accent hover:bg-budget-accent-hover";
export const secondaryRecoveryAction = "inline-flex min-h-11 items-center rounded-xl border border-budget-line bg-budget-surface px-4 text-sm font-semibold hover:bg-budget-subtle";

export function PageError({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-6 px-5 py-10 wrap-anywhere">
      <h1 className="text-4xl font-semibold tracking-tight text-balance">{title}</h1>
      <div className="flex flex-wrap gap-3">{children}</div>
    </main>
  );
}
