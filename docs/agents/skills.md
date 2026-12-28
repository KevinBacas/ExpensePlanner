# Skills locaux

Les 14 skills sont versionnés dans [`.agents/skills`](../../.agents/skills/). Un clone du dépôt contient la sélection complète. Aucune installation globale n’est nécessaire. Depuis la racine, `npm run skills:check` vérifie les fichiers sans télécharger de dépendances.

Codex peut choisir dix skills selon le besoin. Quatre commandes Matt Pocock sont réservées à une demande explicite. Les règles propres à Expense Planner commencent dans [AGENTS.md](../../AGENTS.md).

| Besoin | Skills | Utilisation |
| --- | --- | --- |
| Clarifier une idée | `grilling`, `domain-modeling` | Mettre à l’épreuve les choix importants et consigner les décisions |
| Cadrer et documenter ensemble | `grill-with-docs` | Sur demande, par exemple `$grill-with-docs Repenser la restauration` |
| Préparer une spécification | `to-spec` | Sur demande, suivre [la convention de publication](issue-tracker.md) |
| Concevoir le code | `codebase-design`, `vercel-composition-patterns` | Simplifier les interfaces et la composition React |
| Étudier l’architecture | `improve-codebase-architecture` | Sur demande, comparer les pistes avant un refactoring |
| Concevoir et vérifier l’interface | `impeccable`, `web-design-guidelines` | Suivre le [parcours UI](ui.md) |
| Préserver les performances | `vercel-react-best-practices` | Revoir le rendu React et le chargement Next.js |
| Relire et présenter un changement | `code-review`, `pr` | Revue des conventions et du besoin, puis description de PR si demandée |
| Entretenir les consignes | `writing-for-agents`, `retro` | Clarifier les documents, rétrospective sur demande avec `$retro` |

## Vérifier et mettre à jour

Le [manifeste](../../.agents/skills.lock.json) enregistre pour chaque copie le dépôt, la révision Git, le chemin amont et une empreinte SHA-256 du dossier installé. Le [contrôle](../../.agents/check-skills.mjs) fonctionne hors ligne avec Node.js. Il compare le contenu au manifeste local. Il ne vérifie pas l’identité de l’auteur distant.

1. Lire les changements de la source, récupérer la révision choisie dans un répertoire temporaire et comparer les fichiers. Conserver le nom du champ `name` comme nom de dossier. Chez Vercel, deux chemins amont omettent le préfixe `vercel-`.
2. Conserver les références, les métadonnées et les licences. Les copies Matt Pocock comprennent la licence MIT du dépôt. Impeccable inclut sa licence Apache, ses mentions et son lanceur exécutable. Chez Vercel, conserver les mentions fournies par chaque skill.
3. Mettre à jour ensemble les skills de la source concernée et leurs entrées du manifeste. L’empreinte est celle de `digest` dans le vérificateur. Recalculer seulement les entrées relues. Contrôler le diff avant validation.
4. Exécuter `npm run skills:check`, puis vérifier la découverte dans une nouvelle session Codex. Éviter les installations globales en double.

Le moteur Impeccable est téléchargé et vérifié par son lanceur au premier usage. Le cache local, ignoré par Git, se reconstruit avec cette commande depuis la racine du projet.

```sh
IMPECCABLE_HOME="$PWD/.impeccable/cache" .agents/skills/impeccable/scripts/impeccable context
```

Le contrôle des changements visuels passe par les [consignes UI](ui.md). Aucun hook global n’est nécessaire.

## Réutiliser la sélection en privé

Pour quelques projets, copier uniquement `.agents/` suffit. Le dossier contient les skills, leurs versions et le contrôle autonome. Les copies sont indépendantes. Depuis la racine du projet source, voici un exemple pour un dépôt existant sans dossier `.agents`.

```sh
cible="../MonProjet"
test -d "$cible" && test ! -e "$cible/.agents" && test ! -L "$cible/.agents" &&
  node .agents/check-skills.mjs &&
  cp -R .agents "$cible/.agents" &&
  node "$cible/.agents/check-skills.mjs"
```

Si la cible possède déjà des skills, comparer d’abord les deux inventaires et fusionner les choix explicitement. Dans chaque dépôt, adapter les règles de travail, le produit, les standards, le design, les tests et le suivi des issues. Ajouter le cache du moteur à son fichier d’exclusion Git. Garder les données et le glossaire de chaque produit dans son projet.

Pour gérer plusieurs versions, un dépôt Git local privé contenant uniquement ce dossier permet de poser des tags comme `v1.0.0`. Importer un tag choisi dans chaque projet avec `git archive`, comparer dans un dossier temporaire et valider le diff projet par projet. Les mises à jour restent volontaires et aucune publication n’est nécessaire.
