"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { parseChristmasBackup } from "@/lib/christmas/backup";
import type { ChristmasStoreSnapshot, ChristmasWriteResult } from "@/lib/christmas/store";
import { getFundingAnomalies } from "@/lib/christmas/edition";
import type { ChristmasEdition } from "@/lib/christmas/types";
import { ChristmasFormDialog } from "./christmas/ChristmasFormDialog";
import { downloadChristmasEditions, getWriteError, secondaryAction, textAction } from "./christmas/ui";

interface ChristmasBackupActionsProps {
  snapshot: ChristmasStoreSnapshot;
  onRestore: (editions: ChristmasEdition[]) => ChristmasWriteResult;
}

export function ChristmasBackupActions({ snapshot, onRestore }: ChristmasBackupActionsProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const [pending, setPending] = useState<ChristmasEdition[] | null>(null);
  const [error, setError] = useState("");
  const [restored, setRestored] = useState(false);
  const canDownload = snapshot.editions.length > 0;
  const replacing = canDownload || snapshot.status === "invalid";

  function download() {
    downloadChristmasEditions(snapshot.editions);
  }

  async function readBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    setReading(true);
    setRestored(false);
    setError("");
    try {
      setPending(parseChristmasBackup(await file.text()));
    } catch {
      setError("Ce fichier n’est pas une sauvegarde JSON valide de Noël.");
    } finally {
      setReading(false);
    }
  }

  return (
    <section aria-label="Sauvegarde des éditions de Noël">
      <div className="flex flex-wrap gap-2">
        {canDownload && <button type="button" className={secondaryAction} onClick={download}>Sauvegarder Noël</button>}
        <button type="button" className={secondaryAction} disabled={reading} onClick={() => fileInput.current?.click()}>
          Restaurer Noël
        </button>
        <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={readBackup} />
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-budget-danger">{error}</p>}
      <p role="status" className={restored ? "mt-2 text-sm text-budget-ink" : "sr-only"}>{restored && "Éditions de Noël restaurées."}</p>
      {pending !== null && (
        <ChristmasFormDialog
          title="Restaurer Noël"
          destructive={replacing}
          submitLabel={replacing ? "Remplacer et restaurer" : "Confirmer la restauration"}
          onClose={() => setPending(null)}
          onSubmit={() => {
            const result = onRestore(pending);
            if (result !== "saved") return getWriteError(result);
            setRestored(true);
            return null;
          }}
        >
          <p className="text-sm text-budget-muted">Ce fichier contient {pending.length} {pending.length === 1 ? "édition" : "éditions"}.</p>
          {pending.filter(e => getFundingAnomalies(e).length > 0).map(e => (
            <p key={e.year} className="text-sm text-budget-muted">Noël {e.year} contient {getFundingAnomalies(e).length} anomalie(s) de financement à corriger. Les lignes seront conservées.</p>
          ))}
          {replacing && <p className="text-sm text-budget-muted">La restauration remplacera les données de Noël de ce navigateur.</p>}
          {canDownload && <button type="button" className={textAction} onClick={download}>Télécharger les éditions actuelles</button>}
        </ChristmasFormDialog>
      )}
    </section>
  );
}
