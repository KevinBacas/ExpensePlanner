"use client";

import { useEffect, useRef, useState } from "react";
import { BudgetIcon } from "./BudgetIcon";
import { BudgetBackupActions, type BudgetBackupActionsProps } from "./BudgetBackupActions";
import { EntryForm } from "./EntryForm";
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
  onSuccess: (kind: "add" | "update" | "remove", data?: EntryInput, id?: string) => void;
  onClose: (restoreAddFocus: boolean) => void;
}

type Conflict = { current: Entry | null; draft: EntryInput; operation: "update" | "remove" };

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
  const [screen, setScreen] = useState<"form" | "delete" | "discard" | "conflict">("form");
  const [previousScreen, setPreviousScreen] = useState<"form" | "delete" | "conflict">("form");
  const [conflict, setConflict] = useState<Conflict | null>(null);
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
    if (screen === "discard") { setScreen(previousScreen); return; }
    if (dirty || screen === "delete" || screen === "conflict") {
      setPreviousScreen(screen);
      setScreen("discard");
    } else dialog.current?.close();
  }

  async function write(operation: () => Promise<BudgetWriteResult>, kind: "add" | "update" | "remove",
    draft?: EntryInput) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await operation();
      if (result.status === "saved" || result.status === "unchanged") {
        fallbackFocus.current = kind === "remove" || kind === "add" || !!draft && !!entry && draft.type !== entry.type;
        if (result.status === "saved") {
          onSuccess(kind, draft, kind === "remove" ? undefined : kind === "add" ? result.entryId : entry?.id);
        }
        dialog.current?.close();
      } else if (result.status === "conflict" && draft) {
        setConflict({ current: result.current, draft, operation: kind === "remove" ? "remove" : "update" });
        setScreen("conflict");
      } else {
        setError(result.status === "invalid" && result.reason === "input"
          ? "Ce montant dépasse la plage de calcul autorisée. Réduis le montant et réessaie."
          : "Impossible d’enregistrer. Vérifie le stockage du navigateur et réessaie.");
      }
    } catch {
      setError("Impossible d’enregistrer. Vérifie le stockage du navigateur et réessaie.");
    } finally { busyRef.current = false; setBusy(false); }
  }

  function save(data: EntryInput) {
    void write(() => entry ? onUpdate(entry, data) : onAdd(data), entry ? "update" : "add", data);
  }

  function remove() {
    if (!entry) return;
    const original = conflict?.operation === "remove" && screen === "conflict" ? conflict.current : entry;
    if (original) void write(() => onRemove(original), "remove", original);
  }

  function reapply() {
    if (!conflict) return;
    if (conflict.operation === "remove") {
      if (conflict.current) void write(() => onRemove(conflict.current!), "remove", conflict.draft);
    } else if (conflict.current) {
      void write(() => onUpdate(conflict.current!, conflict.draft), "update", conflict.draft);
    } else {
      void write(() => onAdd(conflict.draft), "add", conflict.draft);
    }
  }

  return <dialog ref={dialog} aria-labelledby="entry-dialog-title"
    onCancel={(event) => { event.preventDefault(); requestClose(); }}
    onClose={() => { if (!dialog.current?.open) onClose(fallbackFocus.current); }}
    className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] min-w-0 max-w-lg wrap-anywhere overscroll-contain rounded-2xl border border-budget-line bg-budget-surface p-[min(5vw,1.25rem)] text-budget-ink shadow-xl backdrop:bg-[#11261e]/60 sm:p-7">
    <div className="mb-5 flex items-start justify-between gap-2">
      <h2 ref={heading} id="entry-dialog-title" tabIndex={-1} className="text-xl font-semibold tracking-tight focus:outline-none">
        {screen === "delete" ? "Supprimer l’entrée ?" : screen === "discard" ? "Abandonner la modification ?" :
          screen === "conflict" ? "Conflit de modification" : entry ? "Modifier l’entrée" : "Ajouter une entrée"}
      </h2>
      <button type="button" aria-label="Fermer" disabled={busy} onClick={requestClose}
        className="grid size-[44px] shrink-0 place-items-center rounded-lg text-budget-muted hover:bg-budget-subtle">
        <BudgetIcon name="close" className="size-[22px]" />
      </button>
    </div>

    <div hidden={screen !== "form"}>
      <EntryForm entry={entry} entries={snapshot.entries} initialType={initialType} busy={busy} canWrite={canEdit}
        onDirtyChange={setDirty} onSubmit={save} onCancel={requestClose}
        onRequestRemove={entry ? () => { setError(""); setScreen("delete"); } : undefined} />
    </div>
    {screen === "delete" && entry && <div>
      <p className="wrap-anywhere text-sm text-budget-muted">« {entry.label || entry.category} » sera retirée de ton budget.</p>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button type="button" disabled={busy} onClick={() => { setError(""); setScreen("form"); }} className="min-h-11 rounded-lg px-4 text-sm font-semibold hover:bg-budget-subtle">Annuler</button>
        <button type="button" disabled={busy || !canEdit} onClick={remove} className="min-h-11 rounded-lg bg-budget-danger px-4 text-sm font-semibold text-budget-on-danger disabled:opacity-50">
          {busy ? "Enregistrement…" : "Supprimer l’entrée"}
        </button>
      </div>
    </div>}
    {screen === "conflict" && conflict && <div className="space-y-3">
      <p className="text-sm text-budget-muted">Cette entrée a changé dans un autre onglet. Vérifie les versions avant de choisir.</p>
      {entry && <details className="rounded-lg border border-budget-line p-3"><summary className="cursor-pointer text-sm font-semibold">Version à l’ouverture</summary><div className="mt-2"><EntryValues entry={entry} /></div></details>}
      <div className="rounded-lg border border-budget-line p-3">
        <p className="mb-2 text-sm font-semibold">Version enregistrée</p>
        {conflict.current ? <EntryValues entry={conflict.current} /> : <p className="text-sm">Cette entrée a été supprimée.</p>}
      </div>
      {conflict.operation === "update" && <div className="rounded-lg border border-budget-line p-3">
        <p className="mb-2 text-sm font-semibold">Ma version</p><EntryValues entry={conflict.draft} />
      </div>}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" disabled={busy} onClick={() => { dialog.current?.close(); }}
          className="min-h-11 rounded-lg px-3 text-sm font-semibold hover:bg-budget-subtle">Conserver la version enregistrée</button>
        <button type="button" disabled={busy || !canEdit} onClick={reapply}
          className="min-h-11 rounded-lg bg-budget-accent px-4 text-sm font-semibold text-budget-on-accent disabled:opacity-50">
          {busy ? "Enregistrement…" : conflict.operation === "remove" ? "Supprimer cette version" : conflict.current ? "Appliquer ma version" : "Créer une nouvelle entrée"}
        </button>
      </div>
    </div>}
    {screen === "discard" && <div>
      <p className="text-sm text-budget-muted">La modification en cours sera perdue.</p>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={() => setScreen(previousScreen)} className="min-h-11 rounded-lg px-3 text-sm font-semibold hover:bg-budget-subtle">Continuer la modification</button>
        <button type="button" onClick={() => { dialog.current?.close(); }} className="min-h-11 rounded-lg bg-budget-danger px-4 text-sm font-semibold text-budget-on-danger">Abandonner</button>
      </div>
    </div>}
    {error && <p role="alert" className="mt-3 text-sm text-budget-danger">{error}</p>}
    {snapshot.status === "invalid" && <div className="mt-3"><BudgetBackupActions snapshot={snapshot} onRestore={onRestore} onReset={onReset} onRefresh={onRefresh} /></div>}
    {snapshot.status === "unavailable" && <p role="alert" className="mt-3 text-sm text-budget-danger">Le stockage est inaccessible. <button type="button" onClick={onRefresh} className="underline">Réessayer la lecture</button></p>}
  </dialog>;
}
