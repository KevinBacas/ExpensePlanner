"use client";

import { useEffect, useRef, useState } from "react";
import { BudgetIcon } from "./BudgetIcon";
import { EntryForm } from "./EntryForm";
import type { Entry, EntryInput, EntryType } from "@/lib/types";

interface EntryDialogProps {
  entry?: Entry;
  initialType: EntryType;
  onSave: (data: EntryInput) => boolean;
  onRemove: () => void;
  onClose: (restoreAddFocus: boolean) => void;
}

export function EntryDialog({ entry, initialType, onSave, onRemove, onClose }: EntryDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const fallbackFocus = useRef(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => {
      element?.close();
    };
  }, []);

  useEffect(() => {
    heading.current?.focus();
  }, [confirming]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="entry-dialog-title"
      onCancel={(event) => {
        if (confirming) {
          event.preventDefault();
          setConfirming(false);
        }
      }}
      onClose={() => {
        if (!dialog.current?.open) onClose(fallbackFocus.current);
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overscroll-contain rounded-2xl border border-budget-line bg-budget-surface p-5 text-budget-ink shadow-xl backdrop:bg-[#11261e]/60 sm:p-7"
    >
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 ref={heading} id="entry-dialog-title" tabIndex={-1} className="text-xl font-semibold tracking-tight focus:outline-none">
          {confirming ? "Supprimer l’entrée ?" : entry ? "Modifier l’entrée" : "Ajouter une entrée"}
        </h2>
        <button
          type="button"
          aria-label="Fermer"
          onClick={() => dialog.current?.close()}
          className="grid size-11 shrink-0 place-items-center rounded-lg text-budget-muted hover:bg-budget-subtle hover:text-budget-ink"
        >
          <BudgetIcon name="close" className="size-5" />
        </button>
      </div>

      {confirming && entry && (
        <div>
          <p className="wrap-anywhere text-sm text-budget-muted">
            « {entry.label || entry.category} » sera retirée de ton budget.
          </p>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="min-h-11 rounded-lg px-4 text-sm font-semibold hover:bg-budget-subtle"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => {
                fallbackFocus.current = true;
                onRemove();
                dialog.current?.close();
              }}
              className="min-h-11 rounded-lg bg-budget-danger px-4 text-sm font-semibold text-budget-on-danger hover:bg-budget-danger-hover"
            >
              Supprimer l’entrée
            </button>
          </div>
        </div>
      )}
      <div hidden={confirming}>
        <EntryForm
          entry={entry}
          initialType={initialType}
          onSubmit={(data) => {
            fallbackFocus.current = !onSave(data);
            dialog.current?.close();
          }}
          onCancel={() => dialog.current?.close()}
          onRequestRemove={entry ? () => setConfirming(true) : undefined}
        />
      </div>
    </dialog>
  );
}
