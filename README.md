# Expense Planner

Expense Planner est une application de budget personnel en français. Tu saisis tes
revenus, dépenses et mises de côté avec leur fréquence. L'application calcule ton
**mois type** et ta **projection sur 12 mois**, catégorie par catégorie. Ton budget
est stocké dans ton navigateur. Budget et Noël restent en mode clair, même si
ton appareil est réglé en mode sombre.

[Ouvrir Expense Planner](https://depenses.notrecoin.app) ·
[Notes de la première version stable (v1.0.0)](https://github.com/KevinBacas/ExpensePlanner/releases/tag/v1.0.0)

## Fonctionnalités

Si tu as commencé une saisie dans Budget ou Noël, le navigateur peut te demander
confirmation avant de revenir en arrière, d’avancer dans l’historique ou de recharger.
Choisis de rester sur la page pour retrouver tes champs. Les brouillons ne sont pas
enregistrés automatiquement.

- **Mois type** : une seule saisie des entrées récurrentes (pas de saisie mois par mois).
- **Trois types d'entrées** :
  - **Revenus** (salaire, prime, aide…)
  - **Dépenses** (loyer, courses, transport…)
  - **Épargne / mise de côté** (vacances, travaux, loisirs…)
- **Fréquence par entrée** :
  - **Mensuel** — compté × 12 sur l'année
  - **Annuel** — une fois par an
  - **Ponctuel** — une seule fois dans l'année
- **Catégories** prédéfinies ou personnalisées, proposées à nouveau pour le même type d’entrée.
  Dans le formulaire, tu peux changer de type et revenir à la catégorie en cours de saisie.
  Si un filtre est vide, ajoute directement une entrée de ce type.
- **Vue « Mois type »** avec le **reste disponible**, les moyennes mensuelles et une liste
  filtrable par type. Les entrées annuelles et ponctuelles sont lissées sur 12 mois.
- **Vue « Année »** avec le **reste annuel** et le détail des totaux par catégorie.
  Sélectionne une catégorie pour retrouver ses entrées, puis reviens à la projection sans perdre ton filtre.
- **Arrondis** — Chaque occurrence est arrondie au centime avant le calcul annuel.
  Une ancienne entrée de 0,015 € par mois compte pour 0,24 € sur l’année.
  Sa valeur d’origine reste dans la sauvegarde tant que tu ne modifies pas son montant.
  Voir [la règle d’arrondi](docs/adr/0008-arrondi-budget-par-occurrence.md).
- **Export Markdown** avec les deux résumés, les montants annuels par entrée et les totaux
  annuels par catégorie. Ce résumé en .md est destiné à la lecture.
- **Sauvegarde JSON** pour télécharger le budget complet et le restaurer dans
  un autre navigateur. Si un budget existe déjà, l'app propose de le télécharger
  avant de demander confirmation pour le remplacer. Vérifie le nom du fichier et le
  nombre d’entrées avant et après restauration. Une alerte signale les sauvegardes vides
  qui effaceraient tes entrées.
- **Persistance locale** : tout est stocké dans le `localStorage` de ton
  navigateur. Les modifications de budget indépendantes entre onglets sont fusionnées.
  Si une même entrée est modifiée, Expense Planner te laisse choisir la version.
  Les navigateurs modernes en HTTPS permettent les écritures coordonnées ; la consultation
  et les exports restent disponibles si ce mécanisme est absent.

## Cadeaux de Noël

L’espace **Cadeaux de Noël** regroupe les cadeaux par année. Pour chaque destinataire,
renseigne les participations promises et les achats avancés. Si le budget dépasse le
prix des achats, attribue la somme à remettre au destinataire, en enveloppe ou par
virement. Si les achats dépassent le budget, répartis la différence entre les proches.

Le bilan compense les avances sur l’ensemble de l’édition et propose les virements
à effectuer à la fin. Les sommes à offrir aux destinataires restent visibles à part.
Le destinataire peut avancer un achat pour son propre cadeau et être remboursé.
Les participations et compléments financent les cadeaux d’autres destinataires.
Le retrait d’une personne est confirmé avec un récapitulatif des données concernées.
Les éditions sont conservées dans le navigateur. Les boutons **Sauvegarder Noël** et
**Restaurer Noël** permettent de récupérer l’ensemble des éditions avec un fichier JSON.

À partir de deux destinataires, sélectionne un prénom pour aller à sa fiche.
La mention « À compléter » repère les fiches qui empêchent de terminer le bilan.
Pour retirer une participation ou un complément, utilise le bouton de retrait ou
saisis zéro sur la ligne existante, puis confirme. Pour créer une ligne, saisis
un montant positif.

Le bilan se met à jour quand un autre onglet modifie Noël. Si un formulaire est ouvert,
ta saisie reste disponible. En cas de conflit, recopie les valeurs que tu souhaites
conserver avant de fermer et de reprendre sur les données actualisées. Les éditions
ne sont pas fusionnées automatiquement. Sur un navigateur sans Web Locks, évite
d’enregistrer dans deux onglets à la fois.

Si les données de Noël sont illisibles, télécharge leur contenu brut avant de restaurer
une sauvegarde JSON valide ou de réinitialiser toutes les éditions. Ces opérations
demandent confirmation et laissent le budget personnel intact.
Voir l’[ADR 0007](docs/adr/0007-persistance-et-recuperation-noel.md).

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
npm test
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
```

Les tests navigateur démarrent le build local sur le port 3217 et utilisent des données fictives.

## Commandes disponibles

| Commande | Description |
| --- | --- |
| `npm run dev` | Lance le serveur de développement. |
| `npm run build` | Produit le build optimisé pour la production. |
| `npm run start` | Lance le build de production (à exécuter après `npm run build`). |
| `npm run lint` | Vérifie le code avec ESLint. |
| `npm test` | Vérifie la persistance du budget et le modèle métier de Noël. |
| `npm run test:e2e` | Vérifie les parcours de données dans Chromium sur un build local. |
| `npm run skills:check` | Contrôle les noms et le contenu des skills locaux, hors ligne. |

## Repères pour contribuer

- [Produit](PRODUCT.md) et [design Prune et pêche](DESIGN.md)
- [Glossaire](GLOSSARY.md) et [décisions d’architecture](docs/adr/)
- [Conventions de développement](CODING_STANDARDS.md) et [consignes des agents](AGENTS.md)
- [Inventaire, mise à jour et réutilisation privée des skills](docs/agents/skills.md)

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
