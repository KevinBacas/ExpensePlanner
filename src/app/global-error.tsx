"use client";

import { PageError, recoveryAction, secondaryRecoveryAction } from "@/components/PageError";
import { lightTheme } from "./theme";
import "./globals.css";

export default function GlobalError() {
  return (
    <html lang="fr">
      <head>
        <title>Erreur de chargement | Expense Planner</title>
        <meta name="color-scheme" content={lightTheme.colorScheme} />
        <meta name="theme-color" content={lightTheme.themeColor} />
      </head>
      <body className="antialiased">
        <PageError title="Impossible d’afficher cette page">
          <button type="button" className={recoveryAction} onClick={() => window.location.reload()}>
            Recharger la page
          </button>
          <form action="/" onSubmit={(event) => {
            if (window.history.length <= 1) return;
            event.preventDefault();
            window.history.back();
          }}>
            <button type="submit" className={secondaryRecoveryAction}>Retour</button>
          </form>
        </PageError>
      </body>
    </html>
  );
}
