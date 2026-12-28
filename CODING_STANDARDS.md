# Conventions de développement

Le prochain lecteur doit pouvoir suivre une saisie depuis le formulaire jusqu’au calcul, à l’enregistrement puis à l’affichage. Une modification métier doit avoir un endroit naturel où intervenir et un test qui en montre les effets.

## Organisation

| Emplacement | Responsabilité |
| --- | --- |
| `src/app` | Routes, métadonnées, thème et composition de page |
| `src/components` | Affichage, formulaires, interactions et focus |
| `src/hooks` | Orchestration React réutilisée et abonnements |
| `src/lib` | Règles métier, formats, sauvegardes et accès au stockage |

Les dépendances vont vers `src/lib`. Garder les calculs purs et les accès au navigateur à la périphérie. Un formulaire transmet une intention à une opération métier. Par exemple, le retrait d’une personne est défini dans [edition.ts](src/lib/christmas/edition.ts). L’écran présente les conséquences et demande confirmation.

## Lisibilité

- Garder TypeScript strict. Traiter les données externes comme `unknown` jusqu’à validation. Utiliser une union discriminée pour les états exclusifs et un `Record` typé pour une correspondance exhaustive. Éviter `any` et les assertions qui masquent une erreur.
- Utiliser des noms anglais explicites en accord avec le [glossaire](GLOSSARY.md), PascalCase pour les composants et types, camelCase pour les valeurs et fonctions. Préciser les unités ambiguës, par exemple `amountCents`. Préférer les exports nommés hors conventions Next.js.
- Garder le texte visible et accessible en français. Nommer une action d’après son effet. Réutiliser les fonctions de formatage du projet.
- Préférer un déroulement direct. Extraire une fonction si elle nomme une règle, isole un effet ou simplifie réellement le lecteur. Ajouter une abstraction ou une dépendance quand un besoin concret en justifie le coût.
- Séparer les variantes lorsque les booléens rendent les combinaisons difficiles à comprendre. Garder l’état au plus près de ses utilisateurs et calculer les valeurs dérivées à partir de la source existante.
- Commenter les raisons difficiles à déduire, par exemple une contrainte de compatibilité ou l’ordre de deux écritures. Lier l’ADR pour l’historique. Supprimer les commentaires qui paraphrasent le code.

## Données locales

- Distinguer une saisie en cours de la version enregistrée. Préserver la saisie après une erreur. Conserver des instantanés stables pour le rendu serveur et les abonnements React.
- Respecter les [formats indépendants](docs/adr/0002-persistance-locale-et-sauvegardes.md) et tester la lecture des sauvegardes antérieures lors de toute évolution. Préserver les données brutes récupérables et demander confirmation avant un remplacement.
- Garder les règles de conflit propres à chaque espace. [Budget](docs/adr/0004-ecritures-budget-coordonnees.md) peut fusionner deux entrées distinctes. [Noël](docs/adr/0007-persistance-et-recuperation-noel.md) impose une décision sur une édition périmée. Mutualiser un bouton de restauration ne justifie pas de fusionner ces règles.
- Vérifier les unités et arrondis aux frontières. Pour Noël, conserver les centimes entiers, les règles de [financement](docs/adr/0005-anomalies-financement-noel.md) et la distinction entre remboursements et versements.

## Vérification

- **Code** — Ajouter un test qui observe le comportement public. Exécuter `npm test`, `npm run lint` et `npm run build`. En cas de correction, reproduire d’abord le défaut et vérifier le test après correction.
- **Parcours, persistance ou interface** — Après le build, exécuter `npm run test:e2e` et vérifier le parcours touché dans le navigateur avec des données fictives. Couvrir selon le risque les erreurs, le retour arrière, la restauration ou deux onglets concurrents.
- **Documentation seule** — Contrôler les liens, les commandes citées et la cohérence avec le code. **Skills** — Exécuter `npm run skills:check` et vérifier leur découverte dans une nouvelle session.
- **Relecture** — Comparer la modification au besoin initial. Chercher les noms ambigus, les règles dupliquées et les couches qui ne font que déléguer. Expliquer tout contrôle manquant.
