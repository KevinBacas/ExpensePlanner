import Head from "next/head";
import { lightTheme } from "@/app/theme";
import { PageError, recoveryAction } from "@/components/PageError";

// Next.js génère la page 500 statique indépendamment de app/global-error.tsx.
export default function ServerError() {
  return (
    <div lang="fr" className="antialiased">
      <Head>
        <title>Erreur serveur | Expense Planner</title>
        <meta name="color-scheme" content={lightTheme.colorScheme} />
        <meta name="theme-color" content={lightTheme.themeColor} />
      </Head>
      <PageError title="Impossible d’afficher cette page">
        <form>
          <button type="submit" className={recoveryAction}>Recharger la page</button>
        </form>
      </PageError>
    </div>
  );
}
