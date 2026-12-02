"use client";

import { useId, useRef, useState, type ChangeEvent } from "react";
import { parseBudgetBackup, serializeBudgetBackup } from "@/lib/budget-backup";
import { downloadTextFile } from "@/lib/download";
import type { RestoreResult } from "@/lib/store";
import type { Entry } from "@/lib/types";

interface BudgetBackupActionsProps {
  entries: Entry[];
  onRestore: (entries: Entry[]) => RestoreResult;
  persistenceFailed: boolean;
}

const actionClass = "min-h-11 rounded-lg px-3 text-sm font-medium text-budget-muted hover:bg-budget-subtle hover:text-budget-ink";
const errorClass = "text-sm text-rose-700 dark:text-rose-300";

export function BudgetBackupActions({ entries, onRestore, persistenceFailed }: BudgetBackupActionsProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const restoreButton = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [pending, setPending] = useState<Entry[] | null>(null);
  const [reading, setReading] = useState(false);
  const [fileError, setFileError] = useState("");
  const [restoreError, setRestoreError] = useState("");
  const [restored, setRestored] = useState(false);
  const hasBudget = entries.length > 0;
  const pendingCount = pending?.length ?? 0;

  function downloadBudget() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const date = `${now.getFullYear()}-${month}-${day}`;
    downloadTextFile(serializeBudgetBackup(entries), "application/json;charset=utf-8", `budget-${date}.json`);
  }

  async function readBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    setReading(true);
    setRestored(false);
    setFileError("");
    setRestoreError("");
    try {
      setPending(parseBudgetBackup(await file.text()));
      dialog.current?.showModal();
      cancel.current?.focus();
    } catch {
      setFileError("Ce fichier n’est pas une sauvegarde JSON valide d’Expense Planner.");
    } finally {
      setReading(false);
    }
  }

  function confirmRestore() {
    if (pending === null) return;
    const result = onRestore(pending);
    if (result !== "restored") {
      setRestoreError(result === "changed"
        ? "Le budget enregistré a changé. Annule la restauration et recharge la page avant de réessayer."
        : "Le navigateur n’a pas pu enregistrer la restauration. Ton budget actuel est intact.");
      return;
    }
    dialog.current?.close();
    setRestored(true);
  }

  return (
    <div>
      <div role="group" aria-label="Sauvegarde du budget" className="flex flex-wrap gap-x-1">
        <button type="button" className={actionClass} onClick={downloadBudget}>
          Sauvegarder le budget
        </button>
        <button
          ref={restoreButton}
          type="button"
          className={`${actionClass} disabled:opacity-50`}
          disabled={reading}
          onClick={() => fileInput.current?.click()}
        >
          Restaurer le budget
        </button>
        <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={readBackup} />
      </div>
      {persistenceFailed && (
        <p role="alert" className={`mt-2 ${errorClass}`}>
          Tes modifications n’ont pas été enregistrées dans le navigateur. Sauvegarde le budget en JSON avant de fermer la page.
        </p>
      )}
      {fileError && <p role="alert" className={`mt-2 ${errorClass}`}>{fileError}</p>}
      <p role="status" className={restored ? "mt-2 text-sm text-budget-ink" : "sr-only"}>
        {restored ? "Budget restauré." : ""}
      </p>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onClose={() => {
          setPending(null);
          restoreButton.current?.focus();
        }}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overscroll-contain rounded-2xl border border-budget-line bg-budget-surface p-5 text-budget-ink shadow-xl backdrop:bg-[#11261e]/60 sm:p-7"
      >
        <h2 id={titleId} className="text-xl font-semibold tracking-tight">Restaurer le budget</h2>
        <div id={descriptionId} className="mt-3 space-y-2 text-sm text-budget-muted">
          <p>Cette sauvegarde contient {pendingCount} {pendingCount > 1 ? "entrées" : "entrée"}.</p>
          {hasBudget && <p>La restauration remplacera ton budget actuel.</p>}
        </div>
        {hasBudget && (
          <button type="button" onClick={downloadBudget} className={`mt-2 ${actionClass}`}>
            Télécharger le budget actuel
          </button>
        )}
        {restoreError && <p role="alert" className={`mt-3 ${errorClass}`}>{restoreError}</p>}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button ref={cancel} type="button" onClick={() => dialog.current?.close()} className={actionClass}>
            Annuler
          </button>
          <button
            type="button"
            onClick={confirmRestore}
            className="min-h-11 rounded-lg bg-budget-accent px-4 text-sm font-semibold text-budget-on-accent hover:bg-budget-accent-hover"
          >
            {hasBudget ? "Remplacer et restaurer" : "Confirmer la restauration"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
