"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { dangerAction, dialogClass, primaryAction, textAction } from "./ui";

interface ChristmasFormDialogProps {
  title: string;
  children: ReactNode;
  onClose: () => void;
  onSubmit: (data: FormData) => string | null;
  submitLabel?: string;
  destructive?: boolean;
}

export function ChristmasFormDialog({ title, children, onClose, onSubmit, submitLabel = "Enregistrer", destructive = false }: ChristmasFormDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => { element?.close(); };
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      className={dialogClass}
      onClose={() => {
        if (!dialog.current?.open) onClose();
      }}
    >
      <h2 id={titleId} className="text-xl font-semibold tracking-tight">{title}</h2>
      <form
        className="mt-4 space-y-4"
        onChange={() => { if (error) setError(null); }}
        onSubmit={(event) => {
          event.preventDefault();
          const failure = onSubmit(new FormData(event.currentTarget));
          setError(failure);
          if (!failure) dialog.current?.close();
        }}
      >
        {children}
        {error && <p role="alert" className="wrap-anywhere text-sm text-budget-danger">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button type="button" className={textAction} onClick={() => dialog.current?.close()}>Annuler</button>
          <button type="submit" className={destructive ? dangerAction : primaryAction}>{submitLabel}</button>
        </div>
      </form>
    </dialog>
  );
}
