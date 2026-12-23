# Persistance du budget personnel

**Statut** — conception et validation d'ensemble confirmées par le propriétaire le 23 décembre 2026.

## Objectif

Garantir que le Mois type, la Projection annuelle, les catégories et l'export du budget reflètent toujours le dernier Budget enregistré. Une modification échouée conserve la saisie, une modification indépendante provenant d'un autre onglet est fusionnée et une donnée illisible peut être récupérée sans être écrasée automatiquement.

L'audit du 23 décembre a examiné GitHub `main` à la révision [`d5c0a68`](https://github.com/KevinBacas/ExpensePlanner/commit/d5c0a68fe1b879e6b6b6ad71d7fdac216a9156a3). Le store accepte actuellement des tableaux malformés au chargement, publie les modifications ordinaires en mémoire avant l'écriture et permet à une écriture obsolète d'écraser les données d'un autre onglet. Le store de Noël fournit déjà un modèle d'injection du stockage et de publication après écriture réussie.

Les décisions de référence sont [ADR 0001](../../adr/0001-separer-budget-et-cadeaux-de-noel.md), [ADR 0002](../../adr/0002-persistance-locale-et-sauvegardes.md) et [ADR 0004](../../adr/0004-ecritures-budget-coordonnees.md). Le vocabulaire métier est défini dans [GLOSSARY.md](../../../GLOSSARY.md).

## 1. Modèle du budget enregistré

Un Budget enregistré correspond aux entrées effectivement présentes dans le stockage du navigateur. Les créations, éditions et suppressions sont des demandes de modification jusqu'à la confirmation de leur écriture. Une évolution du budget enregistré provenant d'un autre onglet actualise les vues, même lorsqu'un formulaire de saisie est ouvert. Le formulaire conserve sa propre saisie et la version de l'entrée sur laquelle il est fondé.

| État | Présentation et actions |
| --- | --- |
| Chargement | Afficher un chargement jusqu'à la première lecture côté navigateur. |
| Prêt | Afficher le budget enregistré. Autoriser les actions lorsque l'écriture sécurisée est disponible. |
| Données invalides | Afficher un état de récupération avec téléchargement des données brutes, restauration depuis une sauvegarde et réinitialisation explicite. |
| Stockage inaccessible | Afficher l'indisponibilité et proposer de réessayer la lecture. Si une version valide était connue, elle reste consultable et exportable avec indication de son statut. Les écritures sont suspendues. |
| Écriture sécurisée indisponible | Afficher un budget valide en consultation et maintenir la sauvegarde et l'export Markdown accessibles. Expliquer pourquoi les actions de modification, restauration et réinitialisation sont indisponibles. |

Le chargement d'une clé de stockage absente ou d'un tableau vide produit un budget vide valide. Une chaîne vide, un JSON non tableau, une entrée malformée ou des identifiants en double déclenchent la récupération.

## 2. Modifications entre onglets

La fusion est effectuée à l'échelle de l'Entrée du budget, identifiée par son ID stable. Une édition compare l'entrée actuellement enregistrée avec celle au début du formulaire ou de la confirmation. Si la cible est identique, la modification est appliquée au dernier budget disponible en conservant toutes les autres entrées. Toute divergence sur cette cible exige une décision explicite, y compris lorsque deux champs différents de la même entrée ont changé.

| Situation | Résultat attendu |
| --- | --- |
| A ajoute une dépense et B ajoute une épargne. | Les deux nouvelles entrées sont présentes après les écritures. Chaque création possède son propre ID. |
| A modifie le loyer et B modifie une assurance. | Les deux modifications sont conservées. |
| A modifie le montant du loyer et B change son libellé. | Conflit de modification de la même entrée. B compare l'entrée enregistrée et sa saisie. |
| A modifie une entrée pendant que B confirme sa suppression. | B examine la version la plus récente avant de confirmer sa suppression. |
| A supprime une entrée que B modifie. | B conserve sa saisie et choisit de l'abandonner ou de créer explicitement une nouvelle entrée, avec un nouvel ID. |
| Les deux onglets suppriment la même entrée. | La seconde demande constate qu'elle est déjà supprimée et termine sans écraser d'autres entrées. |

Lors d'un conflit sur une entrée toujours existante, la vue compare les valeurs de la version enregistrée et celles de la saisie. L'utilisateur choisit de conserver la version enregistrée ou d'appliquer sa propre version complète. Ce choix est vérifié sous verrou contre la version affichée lors de la comparaison. Si elle a changé à nouveau, une nouvelle comparaison est présentée.

## 3. Coordination technique des écritures

Le stockage reste local à l'origine de l'application et conserve les données Budget existantes sous la clé `couple-expense-preview:entries:v2`. Les valeurs stockées restent un tableau JSON d'entrées. Le format de sauvegarde Budget v1 et les sauvegardes Noël indépendantes restent compatibles.

Chaque modification, restauration et réinitialisation demande un verrou exclusif commun à cette clé avec [Web Locks](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API). La section verrouillée est courte et procède dans cet ordre.

1. Lire la dernière valeur enregistrée et déterminer son état.
2. Vérifier la précondition de l'opération contre cette valeur (version d'entrée pour une modification ; contenu complet pour un remplacement).
3. Calculer et valider le prochain budget à partir des entrées les plus récentes.
4. Écrire les données puis publier le nouveau snapshot aux abonnés lorsque l'écriture réussit.

En cas d'erreur, retourner un résultat qui décrit l'échec et conserver la dernière version valide connue. Une opération échouée ne publie pas les montants de la tentative comme Budget enregistré. Si le stockage a pu être relu, sa version la plus récente reste affichée même quand l'écriture est refusée.

La comparaison et l'écriture sont sérialisées entre les onglets qui exécutent cette fonctionnalité et partagent le même verrou. Le verrou est nécessaire parce que le standard Web Storage ne fournit pas d'opération atomique de comparaison et remplacement entre onglets. [Standard Web Storage](https://html.spec.whatwg.org/multipage/webstorage.html).

Le store écoute les événements `storage` pour relire la valeur effective et actualiser les autres onglets. Il traite également la suppression de la clé ou l'effacement du stockage, ignore les clés des autres espaces et notifie directement ses propres abonnés après une écriture réussie. [Événement storage](https://developer.mozilla.org/en-US/docs/Web/API/Window/storage_event).

Sur un navigateur sans Web Locks disponible, le budget reste consultable et exportable autant que la lecture le permet. La fusion fiable sur un navigateur incompatible a été écartée pour éviter de promettre une protection que le mécanisme de comparaison simple ne peut garantir. Les versions antérieures de l'application encore ouvertes dans un onglet ne participent pas au nouveau verrou.

## 4. Validation et compatibilité des données

Toutes les entrées provenant du stockage, d'un fichier de sauvegarde ou d'une mutation traversent les mêmes invariants métier avant d'être utilisées dans les calculs.

- Objet avec un ID non vide et unique, un type et une fréquence reconnus, une catégorie non vide, un libellé textuel et une date de création entière sûre et positive ou nulle.
- Montant numérique fini d'au moins 0,01 €.
- Les montants annualisés à partir des centimes arrondis doivent être représentables avec des entiers sûrs. La somme annuelle des montants absolus doit rester dans `Number.MAX_SAFE_INTEGER` centimes afin de préserver les additions et soustractions du calcul existant.
- Les données historiques calculables qui comportent plus de deux décimales conservent leur valeur d'origine. Une entrée mensuelle de 0,015 € reste ainsi exactement à 0,015 € dans le stockage et dans sa sauvegarde. La politique de normalisation et la cohérence des projections seront abordées dans le chantier de Projection du budget.
- Les nouvelles saisies continuent d'appliquer le comportement actuel d'arrondi au centime. Un montant qui rendrait le prochain budget hors plage sûre est refusé avec un message explicite.

Le fichier de sauvegarde Budget reste un objet JSON `{ version: 1, entries: [...] }`. Les données de stockage valides restent dans leur format actuel. Une sauvegarde de Noël est rejetée comme fichier incompatible. Une donnée historiquement acceptée mais inutilisable par les calculs actuels déclenche la récupération en préservant son contenu brut.

## 5. Récupération et remplacement intégral

Lorsqu'un contenu enregistré est illisible ou invalide, désactiver les modifications ordinaires. L'écran propose trois actions dédiées.

- **Télécharger les données brutes du budget** au format texte, sans modification de leur contenu. Ce fichier est identifiable comme fichier de récupération.
- **Restaurer le budget** à partir d'une sauvegarde JSON Budget v1 intégralement valide, avec confirmation explicite.
- **Réinitialiser le budget** par remplacement par un tableau vide, avec confirmation explicite et possibilité de télécharger préalablement les données brutes.

Une lecture impossible ne doit pas être présentée comme une corruption : si le contenu brut est inaccessible, expliquer l'impossibilité et permettre une nouvelle tentative de lecture. Une lecture valide de données vides retourne l'état budget vide.

Le téléchargement brut reste disponible sur un navigateur capable de lire les données mais dépourvu de Web Locks. La restauration et la réinitialisation nécessitent toutes deux l'écriture sécurisée. Si des données deviennent illisibles pendant une édition, conserver la saisie et signaler que le budget doit être récupéré avant tout enregistrement.

La décision de restauration ou de réinitialisation concerne le budget complet. Le dialogue capture la version enregistrée réelle lors de sa présentation. À la confirmation, le module vérifie cette version sous verrou. Si une écriture a eu lieu dans un autre onglet, il présente à nouveau le budget courant, conserve le fichier importé s'il existe, propose de sauvegarder les données courantes et exige une nouvelle confirmation. Une modification concurrente après cette confirmation implique de recommencer le contrôle.

## 6. Formulaires, erreurs et abandon

- Pendant l'attente de l'écriture, afficher un état d'enregistrement et empêcher la répétition de la soumission.
- En cas de succès, actualiser la vue, fermer le formulaire et conserver le comportement de retour du focus existant. Les messages « Entrée ajoutée », « Entrée modifiée » et « Entrée supprimée » correspondent à un résultat confirmé.
- En cas d'échec de persistance, conserver le formulaire ou la confirmation ouvert avec toutes les valeurs saisies, afficher une erreur actionnable et permettre de réessayer ou d'annuler. L'ajout d'une dépense de 50 € échoué ne réduit pas le Reste disponible affiché.
- En cas de conflit, conserver la saisie et la présenter avec la version enregistrée. Les actions de résolution suivent les règles de la section 2.
- Si l'utilisateur ferme un formulaire dont les valeurs sont modifiées ou abandonne une opération non enregistrée en cours, demander une confirmation. Lors d'un rechargement ou d'une navigation qui entraînerait la perte d'une saisie, utiliser l'avertissement de sortie du navigateur lorsqu'il est disponible. Une annulation confirmée abandonne uniquement cette saisie.

La saisie reste en mémoire dans le formulaire jusqu'à sa résolution. Les exports normaux représentent le Budget enregistré. Les mécanismes de sauvegarde et de récupération des données du budget restent disponibles lorsque le stockage est lisible.

## 7. Organisation du code

- Approfondir `src/lib/store.ts` en un module de persistance Budget qui possède le snapshot stable, la validation d'entrée, les opérations et les résultats métier. Rendre son stockage et son mécanisme de coordination substituables pour les tests, sur le modèle de `createChristmasStore`.
- La validation réutilisable des entrées et la lecture du format Budget v1 sont partagées entre le store et `src/lib/budget-backup.ts`. Les détails de sérialisation des fichiers restent dans le codec.
- `useEntries.ts` devient l'adaptateur React du snapshot et des modifications. Il conserve son rôle dans le calcul des projections actuelles.
- `EntryList.tsx`, `EntryDialog.tsx` et `EntryForm.tsx` portent l'édition, la comparaison explicite des versions et le comportement de retour du focus. Ils ne reconstruisent pas les états de persistance.
- `BudgetBackupActions.tsx` porte le dialogue de récupération et de remplacement intégral, avec les résultats retournés par le store.

Le module de stockage Noël, ses clés et son format de sauvegarde sont des responsabilités distinctes. Les éventuels mécanismes communs aux parcours de restauration des deux espaces pourront être étudiés après ce chantier.

### Interface du module de persistance Budget

L'interface expose la consultation et l'abonnement au snapshot, un rechargement explicite et les opérations suivantes. La lecture, la comparaison, la fusion et l'écriture appartiennent au module.

| Opération | Précondition fournie par l'appelant |
| --- | --- |
| Créer une entrée | Les données de saisie d'une nouvelle entrée. Le module lui attribue une identité stable. |
| Modifier une entrée | L'entrée originale à l'ouverture du formulaire et la saisie complète proposée. |
| Supprimer une entrée | L'entrée examinée lors de la confirmation de suppression. |
| Restaurer un budget | Les entrées validées du fichier et la version complète examinée lors de la confirmation. |
| Réinitialiser le budget | La version complète des données brutes examinée lors de la confirmation. |

Les opérations retournent un résultat explicite. Celui-ci distingue la réussite enregistrée, une action déjà satisfaite, un conflit avec les données actuelles nécessaires à sa résolution, des données invalides, une indisponibilité du stockage ou de l'écriture sécurisée et un échec d'écriture. Les dialogues conservent les montants saisis et reprennent une opération à partir de la version examinée lors de la résolution d'un conflit. Le détail des messages et de la présentation appartient aux vues.

Le seam de test remplace le stockage, l'acquisition du verrou et les notifications de changement par des doubles déterministes. Les tests de fusion et de restauration invoquent les mêmes opérations que l'application. Les comparaisons de versions et la représentation des valeurs stockées restent internes au module.

## 8. Vérifications d'acceptation

Les tests automatisés du Budget seront ajoutés à `npm test` à côté des tests existants de Noël. Les assertions portent sur les résultats observables, les snapshots, le contenu réellement enregistré et les notifications.

| Domaine | Cas à vérifier |
| --- | --- |
| Chargement | Clé absente, tableau vide, données existantes valides, JSON corrompu, tableau `[null]`, type ou fréquence invalide, ID dupliqué, montant hors plage, stockage inaccessible. |
| Compatibilité | Sauvegarde v1 et stockage v2 existants, valeur historique 0,015 € préservée, import Noël incompatible, zéro migration destructive. |
| Écriture | Ajout, édition, suppression, échec de lecture ou écriture, validation refusée, absence de publication avant succès, réessai, ID stable au besoin et notification uniquement pour un nouvel état. |
| Concurrence | Deux stores sur un même stockage et verrou, ajouts simultanés, éditions distinctes, même entrée, suppression concurrente, nouvelle divergence lors d'une résolution et effacement externe. |
| Remplacement | Import valide, invalide et incompatible, annulation, écriture concurrente pendant confirmation, téléchargement brut exact, réinitialisation et restauration en présence de données invalides, échec de remplacement. |
| Interfaces | Saisie conservée, messages de succès conditionnés à l'écriture, comparaison des versions, recréation explicite, formulaire en attente, avertissement d'abandon, focus et consultation sans Web Locks. |

La vérification navigateur inclura une exécution réelle avec deux onglets de même origine, ainsi que les parcours d'ajout, de conflit, d'échec et de récupération. Les contrôles finaux comprennent les tests du Budget et de Noël, ESLint, TypeScript et le build de production.
