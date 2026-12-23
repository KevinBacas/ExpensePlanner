"use client";

import { useEffect, useId, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { parseBudgetBackup, serializeBudgetBackup } from "@/lib/budget-backup";
import { downloadTextFile } from "@/lib/download";
import { budgetStore, type BudgetStoreSnapshot, type BudgetWriteResult } from "@/lib/store";
import type { Entry } from "@/lib/types";

export interface BudgetBackupActionsProps {
  children?: ReactNode;
  snapshot: BudgetStoreSnapshot;
  onRestore: (entries: Entry[], version: string | null) => Promise<BudgetWriteResult>;
  onReset: (version: string | null) => Promise<BudgetWriteResult>;
  onRefresh: () => void;
}

const actionClass = "min-h-11 rounded-lg px-3 text-sm font-medium text-budget-muted hover:bg-budget-subtle hover:text-budget-ink disabled:opacity-50";
const errorClass = "text-sm text-budget-danger";

type Replacement = { kind: "restore"; entries: Entry[] } | { kind: "reset" };

export function BudgetBackupActions({ snapshot, onRestore, onReset, onRefresh, children }: BudgetBackupActionsProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const filesTitle = useRef<HTMLParagraphElement>(null);
  const restoreButton = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const empty = snapshot.status === "ready" && !snapshot.entries.length;
  const titleId = useId();
  const descriptionId = useId();
  const [pending, setPending] = useState<Replacement | null>(null);
  const [version, setVersion] = useState<string | null | undefined>();
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [fileError, setFileError] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [changed, setChanged] = useState(false);

  useEffect(() => {
    const input = fileInput.current;
    const restoreFocus = () => restoreButton.current?.focus();
    input?.addEventListener("cancel", restoreFocus);
    return () => input?.removeEventListener("cancel", restoreFocus);
  }, []);

  function downloadBudget() {
    const now = new Date();
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    downloadTextFile(serializeBudgetBackup(snapshot.entries), "application/json;charset=utf-8", `budget-${date}.json`);
  }

  function downloadRaw() {
    if (snapshot.raw !== undefined) downloadTextFile(snapshot.raw, "text/plain;charset=utf-8", "budget-donnees-brutes-recuperation.txt");
  }

  function showConfirmation(next: Replacement, source: HTMLButtonElement | null) {
    opener.current = source;
    setPending(next);
    setVersion(budgetStore.getSnapshot().version);
    setChanged(false);
    setError("");
    setMessage("");
    dialog.current?.showModal();
    cancel.current?.focus();
  }

  async function readBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) { restoreButton.current?.focus(); return; }
    setReading(true);
    setMessage("");
    setFileError("");
    try {
      const entries = parseBudgetBackup(await file.text());
      showConfirmation({ kind: "restore", entries }, restoreButton.current);
    } catch {
      setFileError("Ce fichier n’est pas une sauvegarde JSON valide du budget Expense Planner.");
      requestAnimationFrame(() => restoreButton.current?.focus());
    } finally {
      setReading(false);
    }
  }

  async function confirmReplacement() {
    if (!pending || version === undefined || busyRef.current || !snapshot.canWrite) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      const result = pending.kind === "restore"
        ? await onRestore(pending.entries, version)
        : await onReset(version);
      if (result.status === "saved" || result.status === "unchanged") {
        setMessage(pending.kind === "restore" ? "Budget restauré." : "Budget réinitialisé.");
        dialog.current?.close();
      } else if (result.status === "changed") {
        setVersion(result.snapshot.version);
        setChanged(true);
        setError("Le budget enregistré a changé. Vérifie les données actuelles avant de confirmer à nouveau.");
      } else {
        setError(result.status === "invalid" && result.reason === "input"
          ? "Cette sauvegarde ne peut pas être enregistrée. Choisis une sauvegarde valide."
          : "Impossible d’enregistrer le budget. Vérifie l’accès au stockage et réessaie.");
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <div>
      {snapshot.status === "invalid" && (
        <div role="alert" className="mb-3 rounded-xl border border-budget-line bg-budget-subtle p-4 text-sm">
          <p className="font-semibold">Les données du budget sont illisibles.</p>
          <p className="mt-1 text-budget-muted">Télécharge les données brutes avant de restaurer une sauvegarde ou de réinitialiser le budget.</p>
        </div>
      )}
      {snapshot.status === "unavailable" && (
        <div role="alert" className="mb-3 rounded-xl border border-budget-line p-4 text-sm">
          <p className="font-semibold">Le stockage du budget est inaccessible.</p>
          <p className="mt-1 text-budget-muted">{snapshot.hasKnownBudget ? "La dernière version connue reste consultable et exportable." : "Réessaie la lecture du stockage."}</p>
          <button type="button" className={actionClass} onClick={onRefresh}>Réessayer la lecture</button>
        </div>
      )}
      {!snapshot.canWrite && snapshot.status !== "unavailable" && snapshot.status !== "loading" && (
        <p className="mb-3 text-sm text-budget-muted">L’écriture sécurisée est indisponible dans ce navigateur. Les modifications et remplacements sont désactivés.</p>
      )}
      <div role="group" aria-label="Fichiers du budget" className="rounded-xl border border-budget-line bg-budget-surface p-3 sm:p-4">
        <p ref={filesTitle} tabIndex={-1} className="text-sm font-semibold">Fichiers du budget</p>
        <p className="mt-1 text-sm text-budget-muted">{snapshot.status === "ready" && (empty ? "Tes entrées resteront dans ce navigateur. " : "Enregistré dans ce navigateur. ")}
          Seule la sauvegarde JSON permet de restaurer le budget.</p>
        <div className="mt-2 flex flex-wrap gap-x-1">
        {snapshot.raw !== undefined && <button type="button" className={actionClass} onClick={downloadRaw}>Télécharger les données brutes du budget</button>}
        <button type="button" className={actionClass} disabled={reading || !snapshot.canWrite || snapshot.version === undefined}
          onClick={() => fileInput.current?.click()} ref={restoreButton}>
          {empty ? "Restaurer une sauvegarde (.json)" : "Restaurer le budget (.json)"}
        </button>
        {snapshot.hasKnownBudget && <button type="button" className={actionClass} onClick={downloadBudget}>Sauvegarder le budget (.json)</button>}
        {snapshot.status === "invalid" && (
          <button type="button" className={actionClass} disabled={!snapshot.canWrite || snapshot.version === undefined}
            onClick={(event) => showConfirmation({ kind: "reset" }, event.currentTarget)}>Réinitialiser le budget</button>
        )}
        <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={readBackup} />
        {children}
        </div>
      </div>
      {fileError && <p role="alert" className={`mt-2 ${errorClass}`}>{fileError}</p>}
      <p role="status" className={message ? "mt-2 text-sm text-budget-ink" : "sr-only"}>{message}</p>
      <dialog ref={dialog} aria-labelledby={titleId} aria-describedby={descriptionId}
        onCancel={(event) => { if (busyRef.current) event.preventDefault(); }}
        onClose={() => {
          setPending(null);
          setError("");
          const restore = opener.current?.isConnected && !opener.current.matches(":disabled")
            ? opener.current : restoreButton.current;
          (restore && !restore.disabled ? restore : filesTitle.current)?.focus();
        }}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overscroll-contain rounded-2xl border border-budget-line bg-budget-surface p-5 text-budget-ink shadow-xl backdrop:bg-[#11261e]/60 sm:p-7">
        <h2 id={titleId} className="text-xl font-semibold tracking-tight">{pending?.kind === "reset" ? "Réinitialiser le budget ?" : "Restaurer le budget"}</h2>
        <div id={descriptionId} className="mt-3 space-y-2 text-sm text-budget-muted">
          {pending?.kind === "restore" && <p>Cette sauvegarde contient {pending.entries.length} {pending.entries.length === 1 ? "entrée" : "entrées"}.</p>}
          <p>{pending?.kind === "reset" ? "Toutes les entrées enregistrées seront supprimées." : "La restauration remplacera le budget enregistré."}</p>
          {changed && <p>Le budget actuel contient {snapshot.status === "invalid" ? "des données illisibles" : `${snapshot.entries.length} entrée(s)`}.</p>}
        </div>
        {snapshot.hasKnownBudget && snapshot.status !== "invalid" && <button type="button" onClick={downloadBudget} className={`mt-2 ${actionClass}`}>Télécharger le budget actuel</button>}
        {snapshot.raw !== undefined && <button type="button" onClick={downloadRaw} className={`mt-2 ${actionClass}`}>Télécharger les données brutes du budget</button>}
        {error && <p role="alert" className={`mt-3 ${errorClass}`}>{error}</p>}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button ref={cancel} type="button" disabled={busy} onClick={() => dialog.current?.close()} className={actionClass}>Annuler</button>
          <button type="button" onClick={confirmReplacement} disabled={busy || !snapshot.canWrite || version === undefined}
            className="min-h-11 rounded-lg bg-budget-accent px-4 text-sm font-semibold text-budget-on-accent hover:bg-budget-accent-hover disabled:opacity-50">
            {busy ? "Enregistrement…" : pending?.kind === "reset" ? "Confirmer la réinitialisation" : "Remplacer et restaurer"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
