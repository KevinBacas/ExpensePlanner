# Expense Planner

Expense Planner aide à projeter un budget personnel sur douze mois et à organiser les cadeaux de Noël en famille, de leur financement prévu jusqu'aux règlements entre proches.

## Langage

### Budget personnel

**Budget personnel** :
Ensemble des **Entrées du budget** à partir desquelles sont calculés le **Mois type** et la **Projection annuelle**.

**Budget enregistré** :
Version du **Budget personnel** dont les entrées ont été enregistrées avec succès dans le navigateur. Elle sert de référence pour le **Mois type** et la **Projection annuelle**.

**Modification en cours** :
Création, édition ou suppression d'une **Entrée du budget** en attente d'enregistrement. La saisie est conservée jusqu'à son enregistrement ou son annulation.

**Conflit de modification** :
Situation dans laquelle la version enregistrée de l'**Entrée du budget** a changé ou a disparu depuis le début d'une **Modification en cours**. L'utilisateur compare la version actuelle et sa modification avant de choisir la suite.

**Sauvegarde du budget** :
Fichier contenant les **Entrées du budget** enregistrées, destiné à leur restauration ou leur transfert vers un autre navigateur.

**Données brutes du budget** :
Contenu du **Budget personnel** conservé tel quel pour permettre sa récupération lorsqu'il est illisible ou contient des entrées invalides. Ces données peuvent être téléchargées indépendamment d'une **Sauvegarde du budget** valide.

**Entrée du budget** :
Montant prévu de type **Revenu**, **Dépense** ou **Épargne**, rattaché à une **Catégorie** et à une **Fréquence**.
_À éviter_ : transaction, opération bancaire.

**Revenu** :
**Entrée du budget** représentant une somme que l'on prévoit de recevoir.

**Dépense** :
**Entrée du budget** représentant une somme que l'on prévoit de dépenser.

**Épargne** :
**Entrée du budget** représentant une somme que l'on prévoit de mettre de côté pour un besoin ou un projet futur. Elle réduit le **Reste disponible**.

**Catégorie** :
Regroupement d'**Entrées du budget** d'un même type, choisi parmi les catégories proposées ou défini par l'utilisateur.

**Fréquence** :
Nombre d'occurrences prévues d'une **Entrée du budget** sur douze mois. Elle est mensuelle (douze occurrences), annuelle (une occurrence récurrente par an) ou ponctuelle (une occurrence exceptionnelle sur l'année).

**Montant par occurrence** :
Somme positive associée à une **Entrée du budget** pour une occurrence de sa **Fréquence** (par exemple 600 € pour une assurance annuelle). Pour les calculs, chaque occurrence est arrondie au centime le plus proche, un demi-centime étant arrondi vers le haut.

**Projection annuelle** :
Total prévisionnel sur douze mois des **Revenus**, **Dépenses** et sommes d'**Épargne**, obtenu en multipliant chaque **Montant par occurrence** arrondi par le nombre d'occurrences de sa **Fréquence**.

**Moyenne mensuelle** :
Montant annualisé divisé par douze. Une dépense annuelle de 600 € représente ainsi 50 € par mois en moyenne.

**Mois type** :
Vue du **Budget personnel** exprimée en **Moyenne mensuelle**, dans laquelle toutes les entrées annuelles et ponctuelles sont lissées sur douze mois.
_À éviter_ : mois en cours.

**Reste disponible** :
Différence entre les **Revenus**, les **Dépenses** et l'**Épargne** d'une même période, calculée comme revenus moins dépenses moins épargne. Une valeur négative correspond à un budget en déficit.
_À éviter_ : solde bancaire, reste à offrir.

### Cadeaux de Noël

**Édition de Noël** :
Ensemble des **Personnes** et de leurs **Cadeaux** pour une année précise. Chaque année possède sa propre édition et son propre **Bilan des règlements**.

**Personne** :
Proche inscrit dans une **Édition de Noël**, qui peut cumuler les rôles de **Participant**, d'**Acheteur**, de **Destinataire** et de **Responsable de la remise** selon les cadeaux concernés.

**Retrait d'une personne** :
Suppression confirmée d'une **Personne** de son **Édition de Noël**. Sa fiche destinataire éventuelle disparaît en entier, avec les avances de tous ses acheteurs. Dans les autres **Cadeaux**, ses références sont retirées et les avances des autres acheteurs sont conservées.

**Destinataire** :
**Personne** à laquelle est destiné un **Cadeau**. Chaque personne peut avoir une seule fiche destinataire dans une **Édition de Noël**.

**Cadeau** :
Ensemble des **Achats avancés** et du **Reste à offrir** pour un **Destinataire**, dont le financement repose sur les **Participations prévues** et les éventuels **Compléments**.

**Participant** :
**Personne** qui prend à sa charge une part du financement du **Cadeau** d'un autre **Destinataire**.

**Participation prévue** :
Montant qu'un **Participant** s'engage à consacrer au **Cadeau** d'un autre **Destinataire**. C'est une promesse de financement dont le règlement est prévu en fin d'édition.
_À éviter_ : avance, paiement.

**Budget prévu** :
Somme des **Participations prévues** pour un **Destinataire**, avant tout **Complément** éventuellement nécessaire.

**Acheteur** :
**Personne** qui a effectivement payé tout ou partie d'un **Achat avancé**. Un destinataire peut avancer un achat pour son propre cadeau et être remboursé.

**Avance d'achat** :
Somme déjà payée par un **Acheteur** pour un **Achat avancé**, prise en compte dans son **Solde** indépendamment de son engagement de financement.

**Achat avancé** :
Achat réellement payé pour un **Destinataire**, dont le montant total est la somme des **Avances d'achat** d'un ou de plusieurs **Acheteurs**.

**Reste à offrir** :
Différence positive entre le **Budget prévu** d'un **Destinataire** et le total de ses **Achats avancés**. Cette somme est réservée à ce destinataire, même si d'autres cadeaux présentent un **Dépassement**, et peut constituer l'intégralité de son **Cadeau**.
_À éviter_ : reste disponible, remboursement.

**Dépassement** :
Différence positive entre le total des **Achats avancés** d'un **Destinataire** et son **Budget prévu**. Il doit être couvert par des **Compléments** affectés à ce cadeau.

**Complément** :
Engagement supplémentaire d'un **Participant** pour couvrir une part du **Dépassement** du **Cadeau** d'un autre **Destinataire**, en plus de sa **Participation prévue** éventuelle.

**Compléments à revoir** :
Ensemble des **Compléments** déjà saisis dont le total est différent du **Dépassement** actuel. Les montants restent disponibles pour être ajustés et le **Bilan des règlements** reste incomplet jusqu'à leur correction.

**Anomalie de financement** :
**Participation prévue** ou **Complément** d'un **Destinataire** à son propre **Cadeau**, conservé dans une édition historique en attente de correction. Elle doit être résolue pour établir le **Bilan des règlements** de l'édition concernée.

**Responsable de la remise** :
**Personne**, distincte du **Destinataire** concerné, chargée de lui remettre le **Reste à offrir** par enveloppe ou virement.

**Remise du reste à offrir** :
Affectation d'un **Responsable de la remise** et d'un mode de remise à un **Reste à offrir** positif. Cette affectation prend fin lorsque ce reste atteint zéro.

**Versement au destinataire** :
Remise prévue du **Reste à offrir** par le **Responsable de la remise**. Elle donne lieu à une ligne distincte dans le **Bilan des règlements**, même si ces personnes ont aussi des remboursements entre elles.
_À éviter_ : remboursement entre proches.

**Solde** :
Position financière d'une **Personne** pour l'ensemble d'une **Édition de Noël**, calculée en ajoutant ses **Avances d'achat** et les **Versements aux destinataires** qu'elle doit effectuer, puis en retirant ses **Participations prévues** et ses **Compléments**. Un solde positif correspond à de l'argent à recevoir, un solde négatif à de l'argent à verser.

**Remboursement entre proches** :
Virement proposé entre deux **Personnes** pour compenser leurs **Soldes** sur l'ensemble d'une **Édition de Noël**. Ces remboursements apparaissent sous « Virements entre proches » dans le bilan.

**Bilan des règlements** :
Synthèse d'une **Édition de Noël** présentant les **Remboursements entre proches** et les **Versements aux destinataires** à effectuer. Le bilan est prêt lorsque chaque **Reste à offrir** positif a une **Remise du reste à offrir**, que les **Compléments** correspondent exactement aux **Dépassements** et que toutes les **Anomalies de financement** sont résolues.
