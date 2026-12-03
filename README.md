# Expense Planner

Expense Planner est une application de budget personnel en français. Tu saisis tes
revenus, dépenses et mises de côté avec leur fréquence. L'application calcule ton
**mois type** et ta **projection sur 12 mois**, catégorie par catégorie. Ton budget
est stocké dans ton navigateur.

[Ouvrir Expense Planner](https://couple-expense-preview.vercel.app) ·
[Notes de la première version stable (v1.0.0)](https://github.com/KevinBacas/ExpensePlanner/releases/tag/v1.0.0)

## Fonctionnalités

- **Mois type** : une seule saisie des entrées récurrentes (pas de saisie mois par mois).
- **Trois types d'entrées** :
  - **Revenus** (salaire, prime, aide…)
  - **Dépenses** (loyer, courses, transport…)
  - **Épargne / mise de côté** (vacances, travaux, loisirs…)
- **Fréquence par entrée** :
  - **Mensuel** — compté × 12 sur l'année
  - **Annuel** — une fois par an
  - **Ponctuel** — une seule fois dans l'année
- **Catégories** prédéfinies + possibilité d'ajouter tes propres catégories.
- **Vue « Mois type »** avec le **reste disponible**, les moyennes mensuelles et une liste
  filtrable par type. Les entrées annuelles et ponctuelles sont lissées sur 12 mois.
- **Vue « Année »** avec le **reste annuel** et le détail des totaux par catégorie.
- **Export Markdown** avec les deux résumés, les montants annuels par entrée et les totaux
  annuels par catégorie.
- **Sauvegarde JSON** pour télécharger le budget complet et le restaurer dans
  un autre navigateur. Si un budget existe déjà, l'app propose de le télécharger
  avant de demander confirmation pour le remplacer.
- **Persistance locale** : tout est stocké dans le `localStorage` de ton
  navigateur. Aucune donnée n'est envoyée sur un serveur.

## Prérequis

- [Node.js](https://nodejs.org/) 20.9 ou plus récent
- npm (fourni avec Node.js)

Vérifie les versions installées :

```bash
node --version
npm --version
```

## Lancer le projet en local

Depuis un clone du dépôt :

```bash
npm ci
npm run dev
```

Ouvre ensuite [http://localhost:3000](http://localhost:3000).

`npm ci` installe exactement les dépendances déclarées dans
[`package-lock.json`](package-lock.json). Lors du développement quotidien,
`npm install` est également utilisable après une mise à jour des dépendances.

## Lancer la version de production

```bash
npm ci
npm run build
npm run start
```

L'application est alors disponible sur [http://localhost:3000](http://localhost:3000).

## Vérifier le projet

```bash
npm run lint
npm run build
```

## Commandes disponibles

| Commande | Description |
| --- | --- |
| `npm run dev` | Lance le serveur de développement. |
| `npm run build` | Produit le build optimisé pour la production. |
| `npm run start` | Lance le build de production (à exécuter après `npm run build`). |
| `npm run lint` | Vérifie le code avec ESLint. |

## Stack technique

- Next.js 16 (App Router) + React 19
- TypeScript
- Tailwind CSS v4
- Stockage : `localStorage` (client uniquement)

## Notes

Les données étant dans le `localStorage`, elles sont propres à ce navigateur et à
cette machine. Vider les données du navigateur pour ce site effacera le budget.

> Note : la structure de données a évolué (clé de stockage `…:entries:v2`). Les
> anciennes données saisies « mois par mois » ne sont pas reprises automatiquement.
