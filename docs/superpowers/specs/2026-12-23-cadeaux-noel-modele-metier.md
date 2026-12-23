# Modèle métier des cadeaux de Noël

**Statut** — conception et validation d'ensemble confirmées par le propriétaire le 23 décembre 2026.

**Complément du 23 décembre 2026** — L’[ADR 0007](../../adr/0007-persistance-et-recuperation-noel.md) précise désormais les contrôles entre onglets et la protection des saisies. Il étend la récupération initialement limitée à une sauvegarde valide en autorisant le téléchargement des données brutes et la réinitialisation confirmée des éditions illisibles. Les règles de financement et de retrait restent inchangées.

## Objectif

Concentrer les mutations de l'Édition de Noël, l'éligibilité des rôles et les règles d'intégrité dans un module métier testable, partagé par les formulaires et les opérations sur les données. Préserver les avances réellement saisies, la préparation des règlements et la compatibilité des éditions existantes.

L'audit du 23 décembre a examiné GitHub `main` à la révision [`d5c0a68`](https://github.com/KevinBacas/ExpensePlanner/commit/d5c0a68fe1b879e6b6b6ad71d7fdac216a9156a3). L'interface et le validateur de sauvegarde acceptent actuellement le financement d'un cadeau par son destinataire. Une sauvegarde peut également réintroduire une affectation de remise invisible alors que le reste à offrir est nul. Les actions de modification, de retrait et de choix des personnes sont réparties entre le tableau de bord, les fiches et les dialogues.

Les décisions structurantes sont [ADR 0001](../../adr/0001-separer-budget-et-cadeaux-de-noel.md), [ADR 0002](../../adr/0002-persistance-locale-et-sauvegardes.md), [ADR 0003](../../adr/0003-reglements-noel-en-fin-edition.md), [ADR 0005](../../adr/0005-anomalies-financement-noel.md) et [ADR 0006](../../adr/0006-retrait-personne-noel-confirme.md). Le langage est défini dans [GLOSSARY.md](../../../GLOSSARY.md). Les règles de calcul initiales figurent dans [la conception du 12 décembre](2026-12-12-cadeaux-noel-design.md).

Le chantier conserve les règles de persistance de Noël actuelles, son format de données et son moteur de calcul. La coordination des écritures entre onglets reste un chantier distinct. Le Bilan est calculé à partir de l'état courant et les règlements sont réalisés en dehors de l'application.

## 1. Modèle et rôles

Une Édition de Noël contient les Personnes et les fiches destinataires d'une année. Une Personne peut financer les cadeaux d'autres destinataires, acheter pour eux, recevoir son cadeau et remettre de l'argent à un autre destinataire. Les rôles s'appliquent à chaque cadeau et aux opérations qui le concernent.

| Rôle ou action | Invariant |
| --- | --- |
| Édition | Une seule édition par année entière comprise entre 1000 et 9999. Chaque année possède ses propres personnes et cadeaux. |
| Personne | ID stable, unique dans l'édition, nom non vide. Plusieurs personnes peuvent porter le même nom. |
| Destinataire | Une seule fiche par personne et par édition, définie par l'ID d'une personne existante. |
| Participation prévue | Un engagement par personne et par destinataire. Son auteur appartient à l'édition et est distinct du destinataire concerné. |
| Complément | Un engagement supplémentaire par personne et par destinataire, distinct d'une participation prévue. Il peut être saisi pour une personne sans participation initiale, à condition qu'elle soit distincte du destinataire. |
| Acheteur | Personne de l'édition ayant réellement avancé de l'argent. Elle peut être le destinataire de l'achat. |
| Achat avancé | ID unique dans la fiche, libellé non vide, au moins une avance strictement positive, un paiement par acheteur. Le total est la somme des avances. |
| Remise du reste à offrir | Affectation à une personne de l'édition distincte du destinataire, avec un mode enveloppe ou virement, pendant que le reste à offrir est positif. |

Les identifiants sont utilisés pour les références, indépendamment des noms. Le renommage d'une personne conserve son identifiant et toutes ses participations, avances et remises. La sélection des personnes éligibles et la validation de chaque opération reposent sur les mêmes règles du module métier.

### Cas métier fondamental

Papa promet 20 € pour Léa. Léa achète elle-même son cadeau pour 15 € et Papa est chargé de lui remettre le reliquat de 5 €. Le bilan propose un remboursement de Papa vers Léa de 15 € et un versement distinct de 5 €. La contribution de Papa est de 20 €. Une participation de Léa à son propre cadeau est refusée.

## 2. Modifications et intégrité des montants

Les opérations métier utilisent des centimes entiers. Les montants enregistrés sont strictement positifs, et la somme de toutes les lignes monétaires d'une édition respecte la limite existante de 100 000 000 000 000 centimes. La saisie de zéro sur une participation prévue ou un complément retire sa ligne ; un acheteur est retiré d'un achat en retirant sa sélection, et il doit rester au moins un acheteur pour conserver cet achat.

Le Budget prévu demeure la somme des Participations prévues. Le Reste à offrir est réservé à son destinataire et le Dépassement se calcule indépendamment pour chaque cadeau. Le module réévalue ces montants après toute modification des engagements, des avances ou des personnes.

### Compléments à revoir

Le comportement existant est conservé. Un dépassement de 15 € peut avoir un complément de 20 € enregistré durant la préparation. La fiche signale 5 € à retirer, et le bilan reste incomplet tant que les compléments ne couvrent pas exactement les 15 €. Une affectation partielle est également autorisée et signalée avec le montant restant à répartir.

Si le dépassement diminue ou disparaît après une modification d'achat, de participation ou de personne, les compléments restants sont conservés pour une correction manuelle. L'utilisateur peut ajuster ou retirer les lignes existantes. L'ajout d'un nouveau complément suppose un dépassement positif. Les montants excédentaires d'un autre cadeau restent réservés au destinataire de cet autre cadeau.

### Affectation de remise

La modification d'un cadeau conserve la remise actuelle lorsque le reste à offrir demeure positif et que son responsable demeure une personne éligible. Si le reste tombe à zéro, l'affectation est retirée immédiatement au sein de cette même modification. Si un reste réapparaît ensuite, l'organisateur choisit à nouveau le mode et le responsable.

Cette règle s'applique également lors d'un retrait de personne ou d'achat. Une remise encore nécessaire dont le responsable a été retiré devient une remise à organiser, affichée dans le bilan en attente.

## 3. Données historiques et anomalies de financement

Une anomalie de financement est une participation ou un complément historique associé au destinataire de son propre cadeau. L'édition peut être structurellement lisible tout en contenant cette anomalie métier. Le nouveau modèle distingue ces états des données illisibles ou de la simple préparation incomplète d'un cadeau.

| Situation | Comportement |
| --- | --- |
| Chargement d'une édition ancienne avec un auto-financement. | Conserver la ligne et son montant exact, l'afficher dans sa fiche avec indication de l'anomalie. |
| Import d'une sauvegarde compatible v1 ou v2 contenant ce cas. | Autoriser la restauration confirmée et signaler les anomalies sur les éditions correspondantes. |
| Modification ordinaire d'une autre donnée valide dans la même édition. | Autoriser la modification et conserver les anomalies existantes inchangées. |
| Tentative d'ajouter ou de modifier positivement un auto-financement. | Refuser l'opération et conserver l'édition précédemment enregistrée. |
| Correction d'une anomalie. | Proposer le retrait explicite de la ligne historique. L'organisateur peut ensuite saisir manuellement des engagements d'autres personnes. |
| Édition contenant plusieurs anomalies. | Autoriser les corrections successives. Le bilan reste incomplet jusqu'à résolution de toutes les anomalies et des autres conditions de préparation. |
| Export avant correction. | Télécharger l'ensemble des éditions en conservant les engagements historiques non conformes. |

L'édition concernée reste consultable et modifiable pendant sa correction. Les totaux de la fiche continuent de refléter les montants conservés, clairement signalés comme à corriger lorsqu'ils incluent une anomalie. Les virements finaux de l'édition sont suspendus. Une autre édition valide reste indépendante.

Le validateur structurel garantit notamment les types, les références aux personnes connues, les identifiants uniques, les montants, les méthodes de remise et les limites de calcul. Il permet de lire les anomalies de financement historiques. Les opérations ordinaires appliquent la règle métier d'interdiction et ne peuvent pas créer, augmenter ou modifier une ligne d'auto-financement existante vers un montant positif. Le retrait d'une ligne historique est une opération explicite.

Une remise historique associée à un reste nul est neutralisée lors du chargement ou de la lecture d'un fichier de sauvegarde. La version normalisée en mémoire libère la référence à son ancien responsable. Les données brutes du navigateur restent intactes jusqu'à un enregistrement réussi, et le fichier de sauvegarde d'origine reste intact. Cette neutralisation conserve les participations, les compléments et les avances d'achat et n'empêche pas la préparation du bilan.

La migration du format de sauvegarde Noël v1, qui prévoyait un acheteur par achat, vers le format v2 multi-acheteurs reste en place. La clé de stockage `couple-expense-preview:christmas:v1` et le format de sauvegarde v2 restent compatibles. Un fichier structurellement invalide conserve le comportement de récupération actuel par sauvegarde valide.

## 4. Retrait d'une personne avec ses références

Le retrait d'une personne est une opération métier unique. Elle concerne l'édition sélectionnée et doit être précédée d'un aperçu de l'impact financier et d'une confirmation unique.

Après confirmation, appliquer les changements dans l'ordre suivant.

1. Retirer la personne de la liste de l'édition.
2. Si elle possède une fiche destinataire, supprimer cette fiche entière, y compris les participations, les compléments, les achats de tous ses acheteurs et sa remise éventuelle.
3. Dans les autres fiches, supprimer toutes les participations et tous les compléments de la personne retirée.
4. Dans chaque achat partagé d'une autre fiche, retirer uniquement l'avance de cette personne. Conserver l'achat et toutes les autres avances s'il reste au moins un acheteur. Retirer l'achat si sa dernière avance disparaît.
5. Retirer toute affectation de remise dont elle était responsable.
6. Recalculer les montants des fiches affectées, retirer les affectations de remise devenues inutiles et conserver les autres compléments pour vérification.
7. Enregistrer l'édition résultante en une seule écriture validée.

Le retrait ne transfère aucun montant supprimé vers un autre participant ou acheteur. Un cadeau dont le budget prévu est réduit ou dont les avances changent utilise les règles ordinaires de calcul du dépassement et du reste à offrir. Si la remise reste nécessaire après le retrait de son responsable, le bilan signale une remise à organiser. Le Bilan est recalculé à partir de l'édition enregistrée après succès de l'écriture.

### Aperçu avant confirmation

Afficher la personne concernée, la fiche destinataire entière qui sera retirée si elle existe, les autres fiches affectées, les montants des participations, compléments et avances qui disparaîtront ainsi que les achats entièrement ou partiellement retirés. Signaler les affectations de remise supprimées et présenter les changements de Budget prévu, d'Achats avancés, de Reste à offrir ou de Dépassement des fiches conservées. Les montants retirés de la fiche entière et des autres fiches sont distingués afin d'éviter tout double comptage.

L'action de confirmation indique clairement que les lignes financières seront retirées. L'utilisateur peut annuler ou sauvegarder les éditions avant de confirmer. L'aperçu et le résultat appliqué dérivent de la même opération métier, sur la même édition. Si l'édition a changé depuis l'aperçu, proposer une nouvelle confirmation fondée sur son état actuel. Si une autre fenêtre a modifié les données persistées, conserver le refus d'écriture du store actuel et demander de recharger avant de recommencer.

### Exemple de retrait

Léa a sa propre fiche, à laquelle Papa contribue 40 € avec un achat avancé de 30 €. Pour Noé, Papa contribue 40 €, Léa 20 €, et un achat de 50 € est partagé entre Papa (30 €) et Léa (20 €). Léa doit remettre les 10 € restants à Noé.

Après retrait confirmé de Léa, sa propre fiche et ses données disparaissent. La fiche de Noé conserve la participation de Papa de 40 € et son avance de 30 € sur l'achat partagé. Le total de l'achat devient 30 €, le reste à offrir demeure 10 € et la remise doit être réorganisée. Le bilan reste en attente du nouveau responsable.

Le retrait séparé d'une fiche destinataire conserve le comportement actuel : une confirmation supprime les engagements et achats de ce cadeau, conserve la personne dans l'édition et préserve ses références aux autres cadeaux.

## 5. Éligibilité et présentation

- Proposer un destinataire à partir des personnes qui n'ont pas encore leur fiche dans cette édition.
- Proposer les autres personnes pour une nouvelle participation prévue ou un nouveau complément, en excluant celles qui possèdent déjà une ligne de ce type sur la fiche. Une modification d'engagement concerne la personne déjà associée à la ligne.
- Proposer toutes les personnes de l'édition pour payer un achat, y compris son destinataire. Conserver le fonctionnement multi-acheteurs et le total de leurs avances.
- Proposer les responsables de remise parmi les autres personnes, lorsque le reste à offrir est positif. Si personne n'est disponible, conserver l'action d'ajout d'une personne.
- Signaler précisément les anomalies de financement historiques sur chaque fiche avec une action de retrait. Le retrait d'une personne est proposé même lorsqu'elle est référencée, avec l'aperçu et la confirmation décrits précédemment.
- Les neuf tests de calcul existants servent de références pour la compensation des soldes, les remises séparées et les états de préparation. Ajouter les anomalies de financement au bilan en attente sans changer l'algorithme de compensation des éditions valides.

Les choix proposés dans l'interface et les règles vérifiées au moment d'appliquer les mutations proviennent du même module métier. Les textes d'erreur, les dialogues, la conversion des champs de formulaire et la mise en page restent des responsabilités de présentation.

## 6. Organisation du code

Le module métier de l'Édition de Noël est une implémentation pure. Il prend des éditions ou des fiches et produit des données validées, des décisions d'éligibilité, des aperçus et des résultats d'opération. Il réutilise les règles de calcul existantes pour normaliser les remises et signaler les états à corriger.

| Module existant | Responsabilité cible |
| --- | --- |
| Module domaine Noël (à créer dans `src/lib/christmas/`) | Création d'édition et de fiche, mutations de personnes et d'engagements, achats, remise, détection et retrait des anomalies, aperçu et retrait atomique d'une personne. |
| `src/lib/christmas/backup.ts` | Lecture et sérialisation des formats v1 et v2, migration des achats simples et recours aux validations structurelles et à la normalisation du module métier. |
| `src/lib/christmas/store.ts` | Stockage, comparaison de la valeur sauvegardée, validation des données écrites et notification après succès. La restauration comprend le chemin de compatibilité historique ; les mutations ordinaires appliquent les invariants de transition. |
| `src/lib/christmas/settlement.ts` | Calcul des totaux, soldes et règlements, signalement des anomalies de financement et des préparatifs incomplets. |
| `ChristmasDashboard`, `ChristmasPeople`, `ChristmasRecipientCard`, `ChristmasRecipientEditor` | Sélection des actions, collecte des valeurs et confirmations, affichage des résultats et erreurs. |

### Interface du module métier

Les opérations nomment les intentions de l'organisateur : créer une édition ou un destinataire, ajouter et renommer une personne, préparer ou appliquer son retrait, retirer une fiche, définir ou retirer une participation ou un complément, créer/modifier/retirer un achat, et choisir la remise. Une mutation acceptée renvoie une édition complète cohérente à persister. Une mutation refusée renvoie un motif explicite et laisse les données initiales disponibles.

La consultation des personnes éligibles, des données normalisées et des anomalies est partagée avec les opérations. Les aperçus de retrait sont calculés par la même logique que la mutation effective, avec l'édition de référence nécessaire pour constater une divergence. Le store reste le seam d'écriture vers le navigateur, et les tests métier passent directement par les opérations pures. Le modèle empêche les nouveaux auto-financements via les commandes ordinaires tout en acceptant de persister les corrections partielles d'une édition historique.

La couche de persistance conserve ses protections actuelles, ses résultats `saved`, `changed`, `invalid`, `failed`, son comportement d'hydratation et le test de conservation des données après un échec. La fusion entre onglets du Budget personnel et la mutualisation générale des parcours de sauvegarde sont des chantiers distincts.

## 7. Scénarios de vérification

| Domaine | Cas à automatiser et vérifier |
| --- | --- |
| Rôles et identité | Destinataire unique, édition unique, IDs stables après renommage, homonymes, références inconnues, financeur et acheteur qui cumulent des rôles distincts. |
| Distinguer financement et avance | Refus d'une nouvelle participation ou d'un complément à son propre cadeau, y compris lors d'une tentative directe ; achat avancé pour soi accepté et remboursement correct ; personne qui finance un autre destinataire. |
| Anomalies historiques | Import v1/v2 et chargement d'une édition avec auto-financement, export sans perte, modification d'un autre cadeau, refus d'une augmentation, retrait d'une ligne puis correction progressive, bilan bloqué jusqu'à résolution complète, autre édition indépendante. |
| Achats et montants | Achat à plusieurs acheteurs, paiement unique par acheteur, montants strictement positifs, montant zéro retire un engagement, limites sûres et préservation de l'édition en cas de refus. |
| Remises et compléments | Remise affectée puis reste nul, normalisation d'une remise historique sans réécriture automatique, reste qui réapparaît, responsable retiré, dépassement réduit, excès de compléments qui reste visible et bilan incomplet. |
| Retrait d'une personne | Aperçu exact d'une personne sans référence, fiche destinataire entière, participations et compléments sur plusieurs fiches, achat partagé conservé, achat sans acheteur retiré, suppression des remises affectées, conservation des autres éditions, annulation et refus de l'écriture obsolète ou échouée. |
| Bilan | Exemples de l'ADR 0003, compensation sur plusieurs cadeaux, remboursements et versements distincts, absence de compensation avec d'autres éditions, ordre déterministe et anomalies correctement présentées. |
| Interface | Listes éligibles, actions explicites sur les anomalies, confirmation unique avec montants et fiches touchées, absence de suppression partielle, message d'erreur précis et actualisation du bilan après réussite. |

Exécuter les tests automatisés du Budget et de Noël, ESLint, TypeScript et le build de production dans la copie d'implémentation. Vérifier également l'interface de Noël avec plusieurs rôles, une sauvegarde historique et le retrait d'une personne impliquée dans plusieurs achats.
