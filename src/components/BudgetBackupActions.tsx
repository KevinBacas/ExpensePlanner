"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { parseBudgetBackup, serializeBudgetBackup } from "@/lib/budget-backup";
import { downloadTextFile } from "@/lib/download";
import { budgetStore, type BudgetStoreSnapshot, type BudgetWriteResult } from "@/lib/store";
import type { Entry } from "@/lib/types";
import { BudgetIcon } from "@/components/BudgetIcon";

export interface BudgetBackupActionsProps {
  children?: ReactNode;
  snapshot: BudgetStoreSnapshot;
  onRestore: (entries: Entry[], version: string | null) => Promise<BudgetWriteResult>;
  onReset: (version: string | null) => Promise<BudgetWriteResult>;
  onRefresh: () => void;
}

export const budgetFileAction = "inline-flex min-h-11 max-w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium wrap-anywhere text-budget-muted hover:bg-budget-subtle hover:text-budget-ink disabled:opacity-50";
const errorClass = "text-sm text-budget-danger";

type Replacement = { kind: "restore"; entries: Entry[]; filename: string } | { kind: "reset" };

function entryCount(count: number) {
  return count === 1 ? "1 entrée" : `${count} entrées`;
}

export function BudgetBackupActions({ snapshot, onRestore, onReset, onRefresh, children }: BudgetBackupActionsProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const activeFile = useRef<File | null>(null);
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

  function stopReading() {
    activeFile.current = null;
    setReading(false);
  }

  function showConfirmation(next: Replacement, source: HTMLButtonElement | null) {
    stopReading();
    opener.current = source;
    setPending(next);
    setVersion(budgetStore.getSnapshot().version);
    setError("");
    setMessage("");
  }

  useLayoutEffect(() => {
    if (!pending) return;
    dialog.current?.showModal();
    cancel.current?.focus();
  }, [pending]);

  function canShowConfirmation() {
    if (!fileInput.current?.isConnected) return false;
    // La récupération peut elle-même partir du formulaire d’une entrée.
    const sourceDialog = fileInput.current.closest("dialog");
    const openDialogs = document.querySelectorAll("dialog[open]");
    return sourceDialog ? openDialogs.length === 1 && sourceDialog.open : openDialogs.length === 0;
  }

  async function readBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) { restoreButton.current?.focus(); return; }
    activeFile.current = file;
    setReading(true);
    setMessage("");
    setFileError("");
    try {
      const text = await file.text();
      if (activeFile.current !== file) return;
      if (!canShowConfirmation()) {
        stopReading();
        setFileError("Restauration interrompue. Sélectionne à nouveau le fichier après avoir fermé la fenêtre en cours.");
        return;
      }
      const entries = parseBudgetBackup(text);
      showConfirmation({ kind: "restore", entries, filename: file.name }, restoreButton.current);
    } catch {
      if (activeFile.current !== file) return;
      stopReading();
      setFileError("Fichier incompatible. Choisis une sauvegarde du budget au format JSON.");
      requestAnimationFrame(() => {
        if (canShowConfirmation()) restoreButton.current?.focus();
      });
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
          <button type="button" className={budgetFileAction} onClick={onRefresh}>Réessayer la lecture</button>
        </div>
      )}
      {!snapshot.canWrite && snapshot.status !== "unavailable" && snapshot.status !== "loading" && (
        <p className="mb-3 text-sm text-budget-muted">L’écriture sécurisée est indisponible dans ce navigateur. Les modifications et remplacements sont désactivés.</p>
      )}
      <div role="group" aria-label="Fichiers du budget" className="rounded-2xl border border-budget-line bg-budget-surface p-4 wrap-anywhere sm:p-5">
        <p ref={filesTitle} tabIndex={-1} className="font-semibold">{empty ? "Tu as déjà un budget ?" : "Fichiers du budget"}</p>
        <p className="mt-1 text-sm text-budget-muted">{snapshot.status === "ready" && "Tes entrées restent dans ce navigateur. "}
          Seule la sauvegarde JSON permet de restaurer le budget.</p>
        <div className="mt-3 flex flex-wrap gap-1">
          {snapshot.raw !== undefined && <button type="button" className={budgetFileAction} onClick={downloadRaw}>Télécharger les données brutes du budget</button>}
          <button type="button" className={`${budgetFileAction} ${empty ? "border border-budget-line" : ""}`} disabled={reading || !snapshot.canWrite || snapshot.version === undefined}
            onClick={() => fileInput.current?.click()} ref={restoreButton}>
            <BudgetIcon name="upload" className="size-4 shrink-0" />
            <span>{reading ? "Lecture en cours…" : empty ? "Restaurer une sauvegarde (.json)" : "Restaurer le budget (.json)"}</span>
          </button>
          {snapshot.hasKnownBudget && <button type="button" className={budgetFileAction} onClick={downloadBudget}>
            <BudgetIcon name="download" className="size-4 shrink-0" />
            <span>Sauvegarder le budget (.json)</span>
          </button>}
          {snapshot.status === "invalid" && (
            <button type="button" className={budgetFileAction} disabled={!snapshot.canWrite || snapshot.version === undefined}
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
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overscroll-contain rounded-2xl border border-budget-line bg-budget-surface p-5 wrap-anywhere text-budget-ink shadow-xl backdrop:bg-[#11261e]/60 sm:p-7">
        <h2 id={titleId} className="text-xl font-semibold tracking-tight">{pending?.kind === "reset" ? "Réinitialiser le budget ?" : "Restaurer le budget"}</h2>
        <div id={descriptionId} className="mt-3 space-y-3 text-sm wrap-anywhere text-budget-muted">
          {pending && <>
            {pending.kind === "restore" && <p className="font-medium text-budget-ink"><bdi>{pending.filename}</bdi></p>}
            <dl className="divide-y divide-budget-line rounded-xl bg-budget-subtle px-3 tabular-nums">
              <div className="flex flex-wrap justify-between gap-x-2 py-2">
                <dt>Budget actuel</dt>
                <dd>{snapshot.status === "ready" ? entryCount(snapshot.entries.length) : "Lecture impossible"}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-x-2 py-2 font-semibold text-budget-ink">
                <dt>{pending.kind === "restore" ? "Après restauration" : "Après réinitialisation"}</dt>
                <dd>{entryCount(pending.kind === "restore" ? pending.entries.length : 0)}</dd>
              </div>
            </dl>
            {pending.kind === "reset" ? <p>Toutes les entrées enregistrées seront supprimées.</p>
              : pending.entries.length === 0 && !empty
              ? <p className="font-semibold text-budget-danger">Cette sauvegarde est vide. La restauration supprimera toutes les entrées enregistrées.</p>
              : !empty && <p>Cette sauvegarde remplacera ton budget actuel.</p>}
          </>}
        </div>
        {snapshot.hasKnownBudget && snapshot.status !== "invalid" && <button type="button" onClick={downloadBudget} className={`mt-2 ${budgetFileAction}`}>Télécharger le budget actuel</button>}
        {snapshot.raw !== undefined && <button type="button" onClick={downloadRaw} className={`mt-2 ${budgetFileAction}`}>Télécharger les données brutes du budget</button>}
        {error && <p role="alert" className={`mt-3 ${errorClass}`}>{error}</p>}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button ref={cancel} type="button" disabled={busy} onClick={() => dialog.current?.close()} className={budgetFileAction}>Annuler</button>
          <button type="button" onClick={confirmReplacement} disabled={busy || !snapshot.canWrite || version === undefined}
            className="min-h-11 rounded-lg bg-budget-accent px-4 text-sm font-semibold text-budget-on-accent hover:bg-budget-accent-hover disabled:opacity-50">
            {busy ? "Enregistrement…" : pending?.kind === "reset" ? "Confirmer la réinitialisation" : empty ? "Confirmer la restauration" : "Remplacer et restaurer"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
