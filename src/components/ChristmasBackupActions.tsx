"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { parseChristmasBackup } from "@/lib/christmas/backup";
import type { ChristmasStoreSnapshot, ChristmasWriteResult } from "@/lib/christmas/store";
import { getFundingAnomalies } from "@/lib/christmas/edition";
import type { ChristmasEdition } from "@/lib/christmas/types";
import { downloadTextFile } from "@/lib/download";
import { ChristmasFormDialog } from "./christmas/ChristmasFormDialog";
import { downloadChristmasEditions, getWriteError, secondaryAction, textAction } from "./christmas/ui";

interface ChristmasBackupActionsProps {
  snapshot: ChristmasStoreSnapshot;
  onRestore: (editions: ChristmasEdition[], expected: ChristmasStoreSnapshot) => ChristmasWriteResult;
  isCurrent: (expected: ChristmasStoreSnapshot) => boolean;
  getRawData: () => string | null;
  refresh: () => ChristmasStoreSnapshot;
  suspended: boolean;
}

export function ChristmasBackupActions({ snapshot, onRestore, isCurrent, getRawData, refresh, suspended }: ChristmasBackupActionsProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const [pending, setPending] = useState<{ editions: ChristmasEdition[]; expected: ChristmasStoreSnapshot } | null>(null);
  const [reset, setReset] = useState<ChristmasStoreSnapshot | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const canDownload = snapshot.status === "ready" && snapshot.editions.length > 0;
  const replacing = canDownload || snapshot.status === "invalid";

  function checkCurrent(expected = snapshot) {
    if (suspended || !isCurrent(expected)) {
      setError(getWriteError("changed"));
      return false;
    }
    return true;
  }

  function download() {
    if (!checkCurrent()) return;
    downloadChristmasEditions(snapshot.editions);
  }

  function downloadRaw() {
    if (!checkCurrent()) return;
    const raw = getRawData();
    if (raw === null || !isCurrent(snapshot)) {
      setError("Les données brutes ne sont plus disponibles. Actualise les données avant de réessayer.");
      return;
    }
    downloadTextFile(raw, "application/octet-stream", "donnees-brutes-noel.txt");
  }

  async function readBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || !checkCurrent()) return;

    const expected = snapshot;
    setReading(true);
    setMessage("");
    setError("");
    try {
      const editions = parseChristmasBackup(await file.text());
      if (!isCurrent(expected)) {
        setError(getWriteError("changed"));
        return;
      }
      // File reading can finish after the user has opened another form.
      if (document.querySelector("dialog[open]")) {
        setError("Une saisie est en cours. Termine-la puis sélectionne à nouveau la sauvegarde.");
        return;
      }
      setPending({ editions, expected });
    } catch {
      setError("Ce fichier n’est pas une sauvegarde JSON valide de Noël.");
    } finally {
      setReading(false);
    }
  }

  return (
    <section aria-label="Sauvegarde des éditions de Noël">
      {snapshot.status === "invalid" && (
        <p className="mb-3 text-sm text-budget-muted">Pour restaurer Noël, choisis une sauvegarde JSON valide. Tu peux aussi conserver les données brutes avant de réinitialiser Noël.</p>
      )}
      <div className="flex flex-wrap gap-2">
        {canDownload && <button type="button" className={secondaryAction} disabled={suspended} onClick={download}>Sauvegarder Noël</button>}
        <button type="button" className={secondaryAction} disabled={reading || suspended} onClick={() => fileInput.current?.click()}>
          Restaurer Noël
        </button>
        <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={readBackup} />
        {snapshot.status === "invalid" && <>
          <button type="button" className={secondaryAction} disabled={suspended} onClick={downloadRaw}>Télécharger les données brutes de Noël</button>
          <button type="button" className={secondaryAction} disabled={suspended} onClick={() => {
            const next = refresh();
            setError("");
            setMessage(next.status === "invalid" ? "Les données de Noël restent illisibles." : "Données de Noël actualisées.");
          }}>Réessayer la lecture</button>
          <button type="button" className={secondaryAction} disabled={suspended} onClick={() => {
            if (checkCurrent()) setReset(snapshot);
          }}>Réinitialiser Noël</button>
        </>}
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-budget-danger">{error}</p>}
      <p role="status" className={message ? "mt-2 text-sm text-budget-ink" : "sr-only"}>{message}</p>
      {pending !== null && (
        <ChristmasFormDialog
          title="Restaurer Noël"
          destructive={replacing}
          submitLabel={replacing ? "Remplacer et restaurer" : "Confirmer la restauration"}
          onClose={() => setPending(null)}
          onSubmit={() => {
            const result = onRestore(pending.editions, pending.expected);
            if (result !== "saved") return getWriteError(result);
            setMessage("Éditions de Noël restaurées.");
            return null;
          }}
        >
          <p className="text-sm text-budget-muted">Ce fichier contient {pending.editions.length} {pending.editions.length === 1 ? "édition" : "éditions"}.</p>
          {pending.editions.filter(e => getFundingAnomalies(e).length > 0).map(e => (
            <p key={e.year} className="text-sm text-budget-muted">Noël {e.year} contient {getFundingAnomalies(e).length} anomalie(s) de financement à corriger. Les lignes seront conservées.</p>
          ))}
          {replacing && <p className="text-sm text-budget-muted">La restauration remplacera les données de Noël de ce navigateur.</p>}
          {canDownload && <button type="button" className={textAction} disabled={suspended} onClick={download}>Télécharger les éditions actuelles</button>}
          {snapshot.status === "invalid" && <button type="button" className={textAction} disabled={suspended} onClick={downloadRaw}>Télécharger les données brutes de Noël</button>}
        </ChristmasFormDialog>
      )}
      {reset !== null && (
        <ChristmasFormDialog
          title="Réinitialiser Noël ?"
          destructive
          submitLabel="Confirmer la réinitialisation"
          onClose={() => setReset(null)}
          onSubmit={() => {
            const result = onRestore([], reset);
            if (result !== "saved") return getWriteError(result);
            setMessage("Données de Noël réinitialisées.");
            return null;
          }}
        >
          <p className="text-sm text-budget-muted">Toutes les données de Noël de ce navigateur seront supprimées. Le budget personnel restera intact.</p>
          <button type="button" className={textAction} disabled={suspended} onClick={downloadRaw}>Télécharger les données brutes de Noël</button>
        </ChristmasFormDialog>
      )}
    </section>
  );
}
