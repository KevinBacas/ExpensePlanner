"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { withChristmasWriteLock } from "@/lib/christmas/store";
import { useChristmasEditing } from "@/hooks/useChristmasEditing";
import { dangerAction, dialogClass, primaryAction, textAction } from "./ui";

interface ChristmasFormDialogProps {
  title: string;
  children: ReactNode;
  onClose: () => void;
  onSubmit: (data: FormData) => string | null;
  submitLabel?: string;
  destructive?: boolean;
  removeLabel?: string;
}

function formSignature(form: HTMLFormElement) {
  return JSON.stringify(Array.from(new FormData(form).entries()));
}

export function ChristmasFormDialog({ title, children, onClose, onSubmit, submitLabel = "Enregistrer", destructive = false, removeLabel }: ChristmasFormDialogProps) {
  const { register, conflicted } = useChristmasEditing();
  useLayoutEffect(register, [register]);
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const initial = useRef("");
  const continueButton = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const [error, setError] = useState<string | null>(null);
  const [confirmRemoval, setConfirmRemoval] = useState(false);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const previousFocus = useRef<HTMLElement | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  function isDirty() {
    return form.current && formSignature(form.current) !== initial.current;
  }

  useEffect(() => {
    const element = dialog.current;
    if (!opener.current) opener.current = document.activeElement as HTMLElement | null;
    initial.current = form.current ? formSignature(form.current) : "";
    element?.showModal();
    return () => {
      element?.close();
      queueMicrotask(() => {
        if (!element?.open && opener.current?.isConnected) opener.current.focus();
      });
    };
  }, []);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (!submitting.current && !isDirty()) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  useEffect(() => {
    if (confirmAbandon) continueButton.current?.focus();
    else if (previousFocus.current) {
      previousFocus.current.focus();
      previousFocus.current = null;
    }
  }, [confirmAbandon]);

  function requestClose() {
    if (submitting.current) return;
    if (isDirty()) {
      previousFocus.current = document.activeElement as HTMLElement | null;
      setConfirmAbandon(true);
    }
    else onClose();
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      className={dialogClass}
      onCancel={(event) => {
        event.preventDefault();
        if (confirmAbandon) setConfirmAbandon(false);
        else requestClose();
      }}
    >
      <h2 id={titleId} className="wrap-anywhere text-xl font-semibold tracking-tight">{confirmAbandon ? "Abandonner la saisie ?" : title}</h2>
      {conflicted && <p role="alert" className="mt-3 wrap-anywhere text-sm text-budget-danger">
        Les données de Noël ont changé ou sont devenues inaccessibles. Choisis « Annuler » pour revenir à l’édition actualisée.
      </p>}
      <form
        ref={form}
        hidden={confirmAbandon}
        aria-busy={busy}
        inert={busy}
        className="mt-4 space-y-4"
        onChange={() => {
          if (error) setError(null);
        }}
        onSubmit={async (event) => {
          event.preventDefault();
          if (conflicted || submitting.current) return;
          const submitter = (event.nativeEvent as SubmitEvent).submitter;
          const data = new FormData(event.currentTarget, submitter);
          submitting.current = true;
          setBusy(true);
          try {
            const failure = await withChristmasWriteLock(() => dialog.current?.open ? onSubmit(data) : null);
            setError(failure);
            if (!failure) onClose();
          } catch {
            setError("Impossible d’enregistrer. Vérifie le stockage du navigateur et réessaie.");
          } finally {
            submitting.current = false;
            setBusy(false);
          }
        }}
      >
        {children}
        {error && <p role="alert" className="wrap-anywhere text-sm text-budget-danger">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button type="button" className={textAction} onClick={requestClose}>Annuler</button>
          <button type="submit" disabled={conflicted || busy} className={destructive ? dangerAction : primaryAction}>
            {busy ? "Enregistrement…" : submitLabel}
          </button>
        </div>
        {removeLabel && (confirmRemoval ? <div className="space-y-2 rounded-lg bg-budget-alert p-3">
          <p className="text-sm">Confirmer le retrait de cette ligne ?</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={textAction} onClick={() => setConfirmRemoval(false)}>Garder la ligne</button>
            <button type="submit" name="action" value="remove" formNoValidate disabled={conflicted} className={dangerAction}>{removeLabel}</button>
          </div>
        </div> : <button type="button" className="inline-flex min-h-11 items-center text-sm font-medium text-budget-danger underline"
          onClick={() => setConfirmRemoval(true)}>{removeLabel}</button>)}
      </form>
      {confirmAbandon && <div className="mt-4 space-y-4">
        <p className="text-sm text-budget-muted">Les modifications de cette saisie seront perdues.</p>
        <div className="flex flex-wrap justify-end gap-2">
          <button ref={continueButton} type="button" className={textAction} onClick={() => setConfirmAbandon(false)}>Continuer</button>
          <button type="button" className={dangerAction} onClick={onClose}>Abandonner</button>
        </div>
      </div>}
    </dialog>
  );
}
