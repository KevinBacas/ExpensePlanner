"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { withChristmasWriteLock } from "@/lib/christmas/store";
import { useChristmasEditing } from "@/hooks/useChristmasEditing";
import { dangerAction, dialogClass, primaryAction, textAction } from "./ui";

export type ChristmasFormResult = string | null | { kind: "field-error" } | { kind: "confirm-removal" };

interface ChristmasFormDialogProps {
  title: string;
  children: ReactNode;
  onClose: () => void;
  onSubmit: (data: FormData) => ChristmasFormResult;
  submitLabel?: string;
  destructive?: boolean;
  focusAfterSave?: string | ((data: FormData) => string);
  removal?: { label: string; onKeep: () => void };
}

function formSignature(form: HTMLFormElement) {
  return JSON.stringify(Array.from(new FormData(form).entries()));
}

export function ChristmasFormDialog({ title, children, onClose, onSubmit, submitLabel = "Enregistrer", destructive = false, focusAfterSave, removal }: ChristmasFormDialogProps) {
  const { register, conflicted } = useChristmasEditing();
  useLayoutEffect(register, [register]);
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const initial = useRef("");
  const continueButton = useRef<HTMLButtonElement>(null);
  const keepButton = useRef<HTMLButtonElement>(null);
  const formError = useRef<HTMLParagraphElement>(null);
  const titleId = useId();
  const [result, setResult] = useState<ChristmasFormResult>(null);
  const [confirmRemoval, setConfirmRemoval] = useState(false);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const previousFocus = useRef<HTMLElement | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const savedTarget = useRef<string | undefined>(undefined);

  function isDirty() {
    return form.current && formSignature(form.current) !== initial.current;
  }

  useEffect(() => {
    const element = dialog.current;
    const sectionTitle = element?.closest("article, section")?.getAttribute("aria-labelledby");
    if (!opener.current) opener.current = document.activeElement as HTMLElement | null;
    initial.current = form.current ? formSignature(form.current) : "";
    element?.showModal();
    return () => {
      element?.close();
      queueMicrotask(() => {
        if (element?.open) return;
        const target = savedTarget.current ?? (!opener.current?.isConnected ? sectionTitle : null);
        if (!target) {
          opener.current?.focus();
          return;
        }
        const heading = document.getElementById(target);
        heading?.focus({ preventScroll: true });
        heading?.scrollIntoView({ block: "start" });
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

  useEffect(() => {
    if (busy) return;
    if (typeof result === "string") formError.current?.focus();
    else if (result?.kind === "field-error") form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    else if (confirmRemoval) keepButton.current?.focus();
  }, [busy, result, confirmRemoval]);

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
          if (result) setResult(null);
          if (confirmRemoval) setConfirmRemoval(false);
        }}
        onSubmit={async (event) => {
          event.preventDefault();
          if (conflicted || submitting.current) return;
          const submitter = (event.nativeEvent as SubmitEvent).submitter;
          const data = new FormData(event.currentTarget, submitter);
          submitting.current = true;
          setBusy(true);
          try {
            const outcome = await withChristmasWriteLock(() => dialog.current?.open ? onSubmit(data) : null);
            setResult(outcome);
            if (outcome === null) {
              savedTarget.current = typeof focusAfterSave === "function" ? focusAfterSave(data) : focusAfterSave;
              onClose();
            } else if (typeof outcome !== "string" && outcome.kind === "confirm-removal") {
              setConfirmRemoval(true);
            }
          } catch {
            setResult("Impossible d’enregistrer. Vérifie le stockage du navigateur et réessaie.");
          } finally {
            submitting.current = false;
            setBusy(false);
          }
        }}
      >
        {children}
        {typeof result === "string" && <p ref={formError} role="alert" tabIndex={-1} className="wrap-anywhere text-sm text-budget-danger">{result}</p>}
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button type="button" className={textAction} onClick={requestClose}>Annuler</button>
          <button type="submit" disabled={conflicted || busy} className={destructive ? dangerAction : primaryAction}>
            {busy ? "Enregistrement…" : submitLabel}
          </button>
        </div>
        {removal && (confirmRemoval ? <div className="space-y-2 rounded-lg bg-budget-alert p-3">
          <p role="status" className="text-sm">Confirmer le retrait de cette ligne ?</p>
          <div className="flex flex-wrap gap-2">
            <button ref={keepButton} type="button" className={textAction} onClick={() => {
              setConfirmRemoval(false);
              setResult(null);
              removal.onKeep();
            }}>Garder la ligne</button>
            <button type="submit" name="action" value="remove" formNoValidate disabled={conflicted} className={dangerAction}>{removal.label}</button>
          </div>
        </div> : <button type="button" className="inline-flex min-h-11 items-center text-sm font-medium text-budget-danger underline"
          onClick={() => { setResult(null); setConfirmRemoval(true); }}>{removal.label}</button>)}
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
