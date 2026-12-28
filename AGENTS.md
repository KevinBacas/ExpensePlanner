# Expense Planner

## Comprendre la demande

- Avant de modifier l’application, lire [le glossaire](GLOSSARY.md) et les ADR concernés selon [le guide métier](docs/agents/domain.md). Budget et Noël partagent ce vocabulaire.
- Pour une idée ouverte, vérifier ce que le dépôt permet déjà de déduire. Si une décision change le parcours, les calculs, la compatibilité ou la portée, utiliser `grilling` avec des cas concrets et une réponse recommandée par question. Traiter directement les petites corrections et les choix techniques réversibles.
- Lorsqu’une règle est décidée, appliquer `domain-modeling`. Mettre à jour le glossaire si le sens change, ajouter un ADR pour les arbitrages durables et actualiser le README pour les usages ou commandes modifiés. Pour les consignes des agents, suivre `writing-for-agents`.

## Réaliser et vérifier

- Suivre [les conventions](CODING_STANDARDS.md). Utiliser `codebase-design` pour les limites de modules, `vercel-composition-patterns` pour les variantes React et `vercel-react-best-practices` pour les performances. Commencer par un test de comportement pour une régression ou une nouvelle règle.
- Pour toute interface, suivre [le parcours de conception et de vérification](docs/agents/ui.md) avec `impeccable` et `web-design-guidelines`. Prendre en charge les choix visuels courants et fournir un aperçu local testable.
- Relire le diff contre le besoin et les conventions. Pour une évolution importante ou une revue demandée, utiliser `code-review` avec la base Git pertinente et la demande ou la spécification de référence. Corriger les écarts dans le périmètre et revérifier.
- Exécuter les [contrôles adaptés](CODING_STANDARDS.md#vérification). Signaler les résultats, limites et décisions prises. Pour une demande d’analyse seule, restituer les constats sans modifier les fichiers.

## Outils du dépôt

- Issues et spécifications sur GitHub dans `KevinBacas/ExpensePlanner`. Suivre [le guide GitHub et ses étiquettes](docs/agents/issue-tracker.md). Utiliser `pr` pour rédiger une description de pull request. Publication uniquement sur demande.
- [Sélection et maintenance des skills](docs/agents/skills.md) pour les mises à jour et les commandes manuelles. Les skills restent dans ce dépôt.
