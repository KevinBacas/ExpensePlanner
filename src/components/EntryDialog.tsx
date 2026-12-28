"use client";

import { useEffect, useRef, useState } from "react";
import { BudgetIcon } from "@/components/BudgetIcon";
import { BudgetBackupActions, type BudgetBackupActionsProps } from "@/components/BudgetBackupActions";
import { EntryForm } from "@/components/EntryForm";
import { FREQUENCY_LABELS, TYPE_LABELS } from "@/lib/constants";
import type { BudgetStoreSnapshot, BudgetWriteResult } from "@/lib/store";
import type { Entry, EntryInput, EntryType } from "@/lib/types";

interface EntryDialogProps {
  entry?: Entry;
  initialType: EntryType;
  snapshot: BudgetStoreSnapshot;
  onAdd: (data: EntryInput) => Promise<BudgetWriteResult>;
  onUpdate: (original: Entry, data: EntryInput) => Promise<BudgetWriteResult>;
  onRemove: (original: Entry) => Promise<BudgetWriteResult>;
  onRestore: BudgetBackupActionsProps["onRestore"];
  onReset: BudgetBackupActionsProps["onReset"];
  onRefresh: () => void;
  onSuccess: (success: EntrySuccess) => void;
  onClose: (restoreAddFocus: boolean) => void;
}

export type EntrySuccess =
  | { kind: "remove" }
  | { kind: "add" | "update"; data: EntryInput; id?: string };

type Change = { kind: "remove"; original: Entry } | { kind: "save"; original?: Entry; data: EntryInput };
type EditingStep =
  | { kind: "form" }
  | { kind: "delete" }
  | { kind: "conflict"; current: Entry | null; change: Change };
type Screen = EditingStep | { kind: "discard"; previous: EditingStep };

function EntryValues({ entry }: { entry: EntryInput }) {
  return <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
    <dt className="text-budget-muted">Type</dt><dd>{TYPE_LABELS[entry.type]}</dd>
    <dt className="text-budget-muted">Catégorie</dt><dd className="wrap-anywhere">{entry.category}</dd>
    <dt className="text-budget-muted">Libellé</dt><dd className="wrap-anywhere">{entry.label || "—"}</dd>
    <dt className="text-budget-muted">Montant</dt><dd>{String(entry.amount).replace(".", ",")} €</dd>
    <dt className="text-budget-muted">Fréquence</dt><dd>{FREQUENCY_LABELS[entry.frequency]}</dd>
  </dl>;
}

export function EntryDialog({ entry, initialType, snapshot, onAdd, onUpdate, onRemove, onRestore, onReset, onRefresh, onSuccess, onClose }: EntryDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const fallbackFocus = useRef(false);
  const busyRef = useRef(false);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [screen, setScreen] = useState<Screen>({ kind: "form" });
  const [error, setError] = useState("");
  const canEdit = snapshot.status === "ready" && snapshot.canWrite;

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => { element?.close(); };
  }, []);
  useEffect(() => { heading.current?.focus(); }, [screen]);
  useEffect(() => {
    if (!dirty && !busy) return;
    function warn(event: BeforeUnloadEvent) { event.preventDefault(); event.returnValue = ""; }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, busy]);

  function requestClose() {
    if (busyRef.current) return;
    if (screen.kind === "discard") setScreen(screen.previous);
    else if (dirty || screen.kind !== "form") setScreen({ kind: "discard", previous: screen });
    else dialog.current?.close();
  }

  function apply(change: Change) {
    if (change.kind === "remove") return onRemove(change.original);
    return change.original ? onUpdate(change.original, change.data) : onAdd(change.data);
  }

  async function write(change: Change) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await apply(change);
      if (result.status === "saved" || result.status === "unchanged") {
        fallbackFocus.current = change.kind === "remove" || !change.original || change.data.type !== entry?.type;
        if (result.status === "saved") {
          if (change.kind === "remove") onSuccess({ kind: "remove" });
          else onSuccess({
            kind: change.original ? "update" : "add",
            id: change.original?.id ?? result.entryId,
            data: change.data,
          });
        }
        dialog.current?.close();
      } else if (result.status === "conflict") {
        setScreen({ kind: "conflict", current: result.current, change });
      } else {
        setError(result.status === "invalid" && result.reason === "input"
          ? "Ce montant dépasse la plage de calcul autorisée. Réduis le montant et réessaie."
          : "Impossible d’enregistrer. Vérifie le stockage du navigateur et réessaie.");
      }
    } catch {
      setError("Impossible d’enregistrer. Vérifie le stockage du navigateur et réessaie.");
    } finally { busyRef.current = false; setBusy(false); }
  }

  function reapply() {
    if (screen.kind !== "conflict") return;
    const { change, current } = screen;
    if (current) void write({ ...change, original: current });
    else if (change.kind === "save") void write({ kind: "save", data: change.data });
  }

  return <dialog ref={dialog} aria-labelledby="entry-dialog-title"
    onCancel={(event) => { event.preventDefault(); requestClose(); }}
    onClose={() => { if (!dialog.current?.open) onClose(fallbackFocus.current); }}
    className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] min-w-0 max-w-lg wrap-anywhere overscroll-contain rounded-2xl border border-budget-line bg-budget-surface p-[min(5vw,1.25rem)] text-budget-ink shadow-xl backdrop:bg-[#11261e]/60 sm:p-7">
    <div className="mb-5 flex items-start justify-between gap-2">
      <h2 ref={heading} id="entry-dialog-title" tabIndex={-1} className="text-xl font-semibold tracking-tight focus:outline-none">
        {screen.kind === "delete" ? "Supprimer l’entrée ?" : screen.kind === "discard" ? "Abandonner la modification ?" :
          screen.kind === "conflict" ? "Conflit de modification" : entry ? "Modifier l’entrée" : "Ajouter une entrée"}
      </h2>
      <button type="button" aria-label="Fermer" disabled={busy} onClick={requestClose}
        className="grid size-[44px] shrink-0 place-items-center rounded-lg text-budget-muted hover:bg-budget-subtle">
        <BudgetIcon name="close" className="size-[22px]" />
      </button>
    </div>

    <div hidden={screen.kind !== "form"}>
      <EntryForm entry={entry} entries={snapshot.entries} initialType={initialType} busy={busy} canWrite={canEdit}
        onDirtyChange={setDirty} onSubmit={data => write({ kind: "save", original: entry, data })} onCancel={requestClose}
        onRequestRemove={entry ? () => { setError(""); setScreen({ kind: "delete" }); } : undefined} />
    </div>
    {screen.kind === "delete" && entry && <div>
      <p className="wrap-anywhere text-sm text-budget-muted">« {entry.label || entry.category} » sera retirée de ton budget.</p>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button type="button" disabled={busy} onClick={() => { setError(""); setScreen({ kind: "form" }); }} className="min-h-11 rounded-lg px-4 text-sm font-semibold hover:bg-budget-subtle">Annuler</button>
        <button type="button" disabled={busy || !canEdit} onClick={() => write({ kind: "remove", original: entry })} className="min-h-11 rounded-lg bg-budget-danger px-4 text-sm font-semibold text-budget-on-danger disabled:opacity-50">
          {busy ? "Enregistrement…" : "Supprimer l’entrée"}
        </button>
      </div>
    </div>}
    {screen.kind === "conflict" && <div className="space-y-3">
      <p className="text-sm text-budget-muted">Cette entrée a changé dans un autre onglet. Vérifie les versions avant de choisir.</p>
      {entry && <details className="rounded-lg border border-budget-line p-3"><summary className="cursor-pointer text-sm font-semibold">Version à l’ouverture</summary><div className="mt-2"><EntryValues entry={entry} /></div></details>}
      <div className="rounded-lg border border-budget-line p-3">
        <p className="mb-2 text-sm font-semibold">Version enregistrée</p>
        {screen.current ? <EntryValues entry={screen.current} /> : <p className="text-sm">Cette entrée a été supprimée.</p>}
      </div>
      {screen.change.kind === "save" && <div className="rounded-lg border border-budget-line p-3">
        <p className="mb-2 text-sm font-semibold">Ma version</p><EntryValues entry={screen.change.data} />
      </div>}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" disabled={busy} onClick={() => { dialog.current?.close(); }}
          className="min-h-11 rounded-lg px-3 text-sm font-semibold hover:bg-budget-subtle">Conserver la version enregistrée</button>
        <button type="button" disabled={busy || !canEdit} onClick={reapply}
          className="min-h-11 rounded-lg bg-budget-accent px-4 text-sm font-semibold text-budget-on-accent disabled:opacity-50">
          {busy ? "Enregistrement…" : screen.change.kind === "remove" ? "Supprimer cette version" : screen.current ? "Appliquer ma version" : "Créer une nouvelle entrée"}
        </button>
      </div>
    </div>}
    {screen.kind === "discard" && <div>
      <p className="text-sm text-budget-muted">La modification en cours sera perdue.</p>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={() => setScreen(screen.previous)} className="min-h-11 rounded-lg px-3 text-sm font-semibold hover:bg-budget-subtle">Continuer la modification</button>
        <button type="button" onClick={() => { dialog.current?.close(); }} className="min-h-11 rounded-lg bg-budget-danger px-4 text-sm font-semibold text-budget-on-danger">Abandonner</button>
      </div>
    </div>}
    {error && <p role="alert" className="mt-3 text-sm text-budget-danger">{error}</p>}
    {snapshot.status === "invalid" && <div className="mt-3"><BudgetBackupActions snapshot={snapshot} onRestore={onRestore} onReset={onReset} onRefresh={onRefresh} /></div>}
    {snapshot.status === "unavailable" && <p role="alert" className="mt-3 text-sm text-budget-danger">Le stockage est inaccessible. <button type="button" onClick={onRefresh} className="underline">Réessayer la lecture</button></p>}
  </dialog>;
}
