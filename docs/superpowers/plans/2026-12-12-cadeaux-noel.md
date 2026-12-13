# Cadeaux de Noël Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Préparer les cadeaux de Noël par destinataire et produire les virements entre proches ainsi que les montants à remettre aux destinataires.

**Architecture:** `/noel` est une page d’Expense Planner. Un module TypeScript calcule le bilan à partir des données d’une édition, persistées dans un espace dédié de `localStorage`. Une sauvegarde JSON permet de transférer les éditions entre navigateurs.

**Tech Stack:** Next.js App Router, React, TypeScript, Tailwind, `localStorage` et `node:test` via `tsx`.

**Spec:** [Design Cadeaux de Noël](../specs/2026-12-12-cadeaux-noel-design.md)

## Contraintes générales

- Une édition par année. Le stockage utilise la clé `couple-expense-preview:christmas:v1`. La sauvegarde des éditions s’effectue depuis `/noel`.
- « Stocker et calculer en centimes entiers. Saisir et afficher les euros selon les conventions françaises. »
- « La première version suppose que les participations restent des promesses jusqu’au bilan et que les virements entre proches sont encore à faire à ce moment-là. »
- « Chaque enveloppe ou virement au destinataire reste une ligne identifiable avec son montant et la personne chargée de le remettre. »
- Suivre les consignes du dépôt pour les libellés français, les Server Components et la lecture du stockage après hydratation. Garder la compatibilité avec Node.js 20.9 et plus récent.

## Cas à vérifier en priorité

| Situation | Résultat attendu | Vérification |
| --- | --- | --- |
| Un achat change après répartition d’un dépassement | Un écart dans les compléments rend le bilan incomplet | `requiresUpdatedOverrunShares`, tâche 1 |
| Une personne reçoit un cadeau et finance les autres | Sa ligne de cadeau reste visible indépendamment de son solde entre proches | `keepsRecipientPayoutSeparate`, tâche 1 |
| La sauvegarde vient d’un autre onglet ou l’écriture échoue | L’action signale le problème et conserve les données avant l’action | `preservesEarlierDataOnFailedWrite`, tâche 2 |
| Un fichier de Noël contient un identifiant incohérent | La restauration refuse le fichier sans écrire | `rejectsDanglingPersonReferences`, tâche 2 |
| Un destinataire reçoit 100 % de son cadeau en argent | La fiche et le bilan fonctionnent dès que le mode et le responsable sont renseignés | Parcours navigateur, tâche 4 |

---

### Task 1: Modéliser l’édition et calculer les règlements

**Fichiers.** Créer `src/lib/christmas/types.ts`, `src/lib/christmas/money.ts`, `src/lib/christmas/settlement.ts` et `src/lib/christmas/settlement.test.ts`. Modifier `package.json` et `package-lock.json` pour ajouter `tsx` en dépendance de développement, compatible avec Node.js 20.9, et le script `test` avec `node --import tsx --test src/lib/christmas/*.test.ts`.

**Interfaces produites.** `ChristmasEdition` contient `year: number`, `people: ChristmasPerson[]` et `recipients: ChristmasRecipient[]`. Une `ChristmasPerson` contient `id: string` et `name: string`. Une `ChristmasRecipient` contient `personId: string`, `pledges: Participation[]`, `purchases: GiftPurchase[]`, `overrunShares: Participation[]` et `delivery: GiftDelivery | null`. Une `Participation` contient `personId: string` et `cents: number`. Un `GiftPurchase` contient `id: string`, `label: string`, `paidById: string` et `cents: number`. Un `GiftDelivery` contient `method: "envelope" | "transfer"` et `paidById: string`.

**Calculs produits.** `parseEuroCents(input: string): number | null` lit une saisie. `formatGiftMoney(cents: number): string` réutilise `formatCurrency`. `getRecipientTotals(recipient: ChristmasRecipient): RecipientTotals` retourne `plannedCents`, `spentCents`, `remainderCents` et `overrunCents`, toutes de type `number`. `buildChristmasSettlement(edition: ChristmasEdition): ChristmasSettlement` retourne une union discriminée par `status`. `pending` expose `issues: SettlementIssue[]` avec `recipientId: string`, `reason: "missing-delivery" | "unallocated-overrun"` et `cents: number`. Un dépassement indique en plus le montant restant à répartir signé, `remainingCents: number`. `ready` expose `balances: PersonBalance[]`, `reimbursements: Reimbursement[]` et `payouts: GiftPayout[]`. Une ligne de solde a `personId` et `cents` signés. Un remboursement a `fromId`, `toId` et `cents`. Un versement destinataire a `recipientId`, `paidById`, `method` et `cents`.

- [ ] Ajouter les tests du tableau avec `node:test` et `node:assert/strict`. Les montants des fixtures représentent des centimes entiers.

  | Test | Entrées et assertions |
  | --- | --- |
  | `balancesTheLeaExample` | Participations Maman `4000`, Papa `3000`, Moi `3000`, achat par Moi `8000`. Si Moi remet l’enveloppe, attendre les remboursements Maman → Moi `4000` et Papa → Moi `3000`, ainsi que Moi → Léa `2000` en enveloppe. Si Papa effectue le virement, attendre Maman → Moi `4000`, Papa → Moi `1000`, et Papa → Léa `2000` par virement. |
  | `netsAcrossRecipients` | Au premier exemple avec Moi responsable de l’enveloppe, ajouter le cadeau de Noé payé `2500` par Papa et financé `2500` par Moi. Attendre Maman → Moi `4000`, Papa → Moi `500` et la même enveloppe pour Léa. |
  | `keepsRecipientPayoutSeparate` | Léa contribue `1000` à un cadeau acheté par Moi. Avec le premier exemple, attendre une ligne Léa → Moi `1000` pour les remboursements et une ligne Moi → Léa `2000` pour l’enveloppe. |
  | `requiresUpdatedOverrunShares` | Budget `10000`, achats `12000`, compléments `1000` pour Maman et `1000` pour Papa. Attendre `ready`. Modifier les achats à `12100`. Attendre `pending` et la raison `unallocated-overrun` avec `cents: 2100`. |
  | `handlesMoneyAtTheCent` | `parseEuroCents("0,10") === 10`, `parseEuroCents("0.20") === 20`, `parseEuroCents("1,005") === null`, `parseEuroCents("-1") === null`. Des achats à `10` et `20` pour un budget de `30` donnent `remainderCents: 0`, `overrunCents: 0` et `payouts: []`. |
  | `requiresDeliveryForPositiveRemainders` | Budget `2000`, aucun achat et aucun mode. Attendre `pending` avec `missing-delivery` et `cents: 2000`. Après désignation du responsable et du mode, attendre `ready` avec un versement de `2000`. |

- [ ] Lancer `npm test` et observer les échecs dus aux fonctions à implémenter.
- [ ] Écrire les types et les fonctions. Convertir les chiffres de la saisie directement en centimes, avec une virgule ou un point et jusqu’à deux décimales. Appliquer le bilan de la spécification en ne comptant un complément que pour un dépassement correspondant et un versement que pour un reliquat positif. Trier les soldes à payer et à recevoir par montant décroissant puis par ordre des personnes dans l’édition. À partir du premier élément de chaque liste, transférer le plus petit des deux soldes restants et avancer dans la liste dont le solde est épuisé. Écarter les soldes à zéro. Utiliser uniquement les personnes de l’édition comme contreparties internes.
- [ ] Relancer `npm test` et vérifier que les six cas passent. Commiter les fichiers de cette tâche avec le message `Add Christmas gift settlement calculations`.

### Task 2: Persister les éditions et préparer leur sauvegarde

**Fichiers.** Créer `src/lib/christmas/backup.ts`, `src/lib/christmas/store.ts` et `src/lib/christmas/store.test.ts`.

**Interfaces produites.** `parseChristmasBackup(text: string): ChristmasEdition[]` lève une erreur sur un fichier invalide. `serializeChristmasBackup(editions: ChristmasEdition[]): string` produit un objet JSON avec `format: "expense-planner/christmas"`, `version: 1` et `editions`. `createChristmasStore(getStorage: () => Pick<Storage, "getItem" | "setItem">): ChristmasStore` expose `getSnapshot(): ChristmasStoreSnapshot`, `subscribe(listener: () => void): () => void`, `saveEdition(edition: ChristmasEdition): ChristmasWriteResult` et `restore(editions: ChristmasEdition[]): ChristmasWriteResult`. Le module exporte également `getChristmasServerSnapshot(): ChristmasStoreSnapshot` et l’instance `christmasStore` pour le navigateur. Un snapshot a `status: "loading" | "ready" | "invalid" | "unavailable"` et `editions: ChristmasEdition[]`. Les résultats d’écriture sont `"saved" | "changed" | "invalid" | "failed"`.

- [ ] Ajouter les scénarios avec un faux `Storage` en mémoire et des fixtures locales.

  | Test | Assertion |
  | --- | --- |
  | `roundTripsChristmasEditions` | Après deux sauvegardes pour `2026` et `2027`, puis une mise à jour de `2026`, une nouvelle instance recharge les deux éditions dont exactement une `2026`. Exporter puis parser rend les mêmes données. |
  | `preservesEarlierDataOnFailedWrite` | Faire lever `setItem` lors d’une modification ou d’une restauration. Attendre `failed`, un snapshot identique et les données précédentes intactes. Simuler ensuite un autre onglet qui change la valeur avant l’écriture et attendre `changed`. |
  | `rejectsDanglingPersonReferences` | Un achat avec `paidById: "missing"`, une année en double, un montant fractionnaire, un versement du destinataire à lui-même et une sauvegarde JSON du budget personnel sont refusés. Aucun de ces cas ne remplace la chaîne de stockage précédente. |
  | `recoversFromInvalidStorage` | Une chaîne illisible produit `invalid`. Une restauration valide explicitement choisie la remplace et le nouveau snapshot passe à `ready`. |

- [ ] Lancer `npm test` et observer les échecs des nouveaux scénarios.
- [ ] Implémenter le schéma versionné et valider à l’entrée la forme, les IDs, leurs références et les montants. Vérifier l’unicité des années, des personnes et des destinataires, des participations d’une même personne pour un destinataire et des achats sur une fiche. Les montants persistés sont des entiers strictement positifs, et la somme de toutes les lignes monétaires par édition doit rester inférieure ou égale à `100_000_000_000_000` centimes pour préserver le formatage au centime. Un complément qui ne correspond plus au dépassement reste une donnée valide à corriger dans le bilan. Une édition peut contenir plusieurs personnes de même prénom, identifiées par leur ID.
- [ ] Donner au store un snapshot serveur stable en chargement et lire le navigateur à la première consultation côté client. Comparer la chaîne stockée à celle lue avant d’enregistrer. Publier le nouveau snapshot après une écriture réussie. Bloquer les modifications ordinaires si le stockage est illisible. Autoriser `restore` avec un contenu validé et une valeur stockée toujours identique à celle lue, y compris si cette valeur était illisible. Utiliser le même format JSON pour le stockage et la sauvegarde.
- [ ] Relancer `npm test` et vérifier les scénarios de stockage. Commiter avec `Persist and back up Christmas editions`.

### Task 3: Ajouter le parcours de préparation

**Fichiers.** Créer `src/app/noel/page.tsx`, `src/hooks/useChristmas.ts`, `src/components/PlannerHeader.tsx`, `src/components/ChristmasDashboard.tsx` et `src/components/ChristmasRecipientCard.tsx`. Modifier `src/components/BudgetDashboard.tsx` pour utiliser le même en-tête.

**Interfaces.** `useChristmas(): { snapshot: ChristmasStoreSnapshot; saveEdition: ChristmasStore["saveEdition"]; restore: ChristmasStore["restore"] }` connecte le store avec `useSyncExternalStore`. `PlannerHeader({ active, actions }: { active: "budget" | "christmas"; actions?: ReactNode })` expose les liens « Mon budget » et « Cadeaux de Noël ». `ChristmasRecipientCard` reçoit `recipient: ChristmasRecipient`, `people: ChristmasPerson[]` et `onUpdate: (recipient: ChristmasRecipient) => ChristmasWriteResult`. Le tableau de bord compose `ChristmasEdition` et appelle `saveEdition` après chaque action validée.

- [ ] Avant de créer la route, lancer `npm run dev`. Visiter `/noel` et noter que la page de préparation n’est pas encore accessible.
- [ ] Créer `/noel` comme Server Component avec un titre de page en français. Ajouter l’en-tête partagé avec `aria-current="page"`. Passer l’action d’export Markdown existante au tableau de bord personnel par `actions`. Garder un lien d’évitement et une cible principale sur les deux pages.
- [ ] Afficher les éditions, sélectionner celle de l’année en cours si elle existe, sinon la dernière édition enregistrée, et proposer une création explicite. Permettre l’ajout et le renommage d’une personne, ainsi que l’ajout d’un destinataire depuis cette liste. Utiliser des IDs stables indépendants du nom. Une suppression de personne cesse d’être disponible tant qu’une fiche référence son ID. La suppression d’une fiche demande confirmation avant de retirer les données qui lui sont attachées.
- [ ] Afficher sur chaque fiche le budget prévu, les achats, le reste à offrir ou le dépassement. Prévoir l’ajout, la modification et le retrait des participations et des achats. Une saisie de zéro efface une participation ou un complément. Réutiliser `parseEuroCents` pour vérifier la saisie. Quand l’écart est positif, afficher le sélecteur d’enveloppe ou de virement et un responsable différent du destinataire. Afficher les compléments et l’écart à ajuster si un dépassement ou des compléments subsistent. Effacer l’affectation du reliquat si le montant à offrir tombe à zéro. Quand le dépassement tombe à zéro, conserver les compléments et indiquer les montants à retirer.
- [ ] Vérifier dans le navigateur à 375 px et au clavier le parcours `/` → `/noel` → édition `2026` → création de Léa → participation de Maman `40` → achat par Moi `30,50`. Attendre un budget de `40 €`, des achats de `30,50 €` et `9,50 €` à offrir. Renommer Léa, recharger, puis créer `2027` et vérifier la présence des deux éditions et leurs données propres. Vérifier que les vues Mois type et Année ainsi que l’export Markdown restent accessibles depuis `/`.
- [ ] Exécuter `npm test` et `npm run lint`. Commiter avec `Add the Christmas gift planning workspace`.

### Task 4: Afficher le bilan et brancher la sauvegarde

**Fichiers.** Créer `src/components/ChristmasSettlement.tsx` et `src/components/ChristmasBackupActions.tsx`. Modifier `src/components/ChristmasDashboard.tsx` et `README.md`.

**Interfaces.** `ChristmasSettlement` reçoit `settlement: ChristmasSettlementResult` et `people: ChristmasPerson[]`. Importer le type `ChristmasSettlement` du module de calcul sous l’alias `ChristmasSettlementResult`. La sauvegarde reçoit `snapshot: ChristmasStoreSnapshot` et `onRestore: (editions: ChristmasEdition[]) => ChristmasWriteResult`. Réutiliser `downloadTextFile` dans `src/lib/download.ts` et le format et la validation de la tâche 2.

- [ ] Dans le navigateur, saisir les montants de l’exemple de Léa et ouvrir le bilan. Constater que le détail des remboursements et des versements reste à intégrer.
- [ ] Brancher `buildChristmasSettlement` à l’édition affichée. Afficher les raisons précises associées aux fiches dans un bilan `pending`. Dans un bilan `ready`, lister les virements entre proches avec le payeur, le destinataire et le montant, puis les sommes à offrir avec le responsable et le moyen de remise. Afficher « Aucun remboursement entre proches » si la liste des virements est vide. Afficher l’invitation à ajouter un destinataire dans une édition vide.
- [ ] Ajouter « Sauvegarder Noël » et « Restaurer Noël ». Télécharger toutes les éditions dans `cadeaux-noel-AAAA-MM-JJ.json`. Après lecture d’un fichier, demander confirmation avant d’écraser des éditions existantes et proposer leur téléchargement. Afficher le résultat de l’opération et laisser les données à l’écran en cas d’erreur. Permettre une restauration confirmée lorsque le stockage est illisible. Documenter le parcours, la sauvegarde et l’hypothèse des virements effectués à la fin dans le README.
- [ ] Reprendre l’exemple à 100 €. Avec Moi responsable de l’enveloppe, vérifier `40 €` de Maman et `30 €` de Papa vers Moi, plus `20 €` en enveloppe de Moi vers Léa. Passer à un virement de Papa. Vérifier `40 €` de Maman et `10 €` de Papa vers Moi, plus `20 €` de Papa vers Léa. Ajouter un autre destinataire au cadeau entièrement en argent, affecter le mode et le responsable, et vérifier son versement. Augmenter le prix d’un cadeau au-delà de son budget, vérifier le motif en attente, répartir l’écart et vérifier le retour du bilan final.
- [ ] Tester l’export et la restauration dans un profil de navigateur distinct. Tenter l’import d’une sauvegarde du budget personnel et vérifier qu’elle laisse les éditions intactes. Tester une erreur d’écriture et la confirmation de remplacement. En cas d’écriture refusée, vérifier que les montants affichés correspondent à la dernière version persistée. Vérifier que les champs et les confirmations restent utilisables au clavier.
- [ ] Exécuter `npm test`, `npm run lint` et `npm run build`. Vérifier que les tests passent et que la route `/noel` apparaît dans le build. Commiter avec `Show Christmas settlements and restore actions`.
