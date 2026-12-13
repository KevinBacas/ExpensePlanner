# Cadeaux de Noël dans Expense Planner

## Objectif

Une personne organise les cadeaux de Noël de la famille dans Expense Planner. Pour chaque destinataire, elle note les participations promises et les achats réellement payés. À la fin, elle obtient les remboursements à faire entre les personnes qui financent Noël et la somme à remettre à chaque destinataire, en enveloppe ou par virement.

Le reste du budget revient à la personne qui reçoit le cadeau. Pour la première version, l’espace Noël est local et les virements entre proches sont faits à la fin. Le choix de la personne chargée de remettre l’excédent et la répartition des dépassements font partie du fonctionnement proposé.

## Intégration dans l’app

Deux approches ont été envisagées. Ajouter les cadeaux à la vue « Année » réutiliserait l’écran actuel. Cette vue projette les revenus, dépenses et économies d’un budget personnel. Il faudrait lui ajouter les destinataires, les personnes qui financent Noël et les remboursements, qui suivent des règles différentes.

Un espace « Cadeaux de Noël » accessible depuis la navigation d’Expense Planner garde le budget de chaque destinataire et les remboursements dans un même parcours. C’est l’approche proposée. Une édition par année permet de retrouver les données du Noël précédent. La première version est tenue par une seule personne, dans le navigateur, avec une sauvegarde JSON des éditions exportable et restaurable depuis cet espace.

## Parcours

1. **Préparer Noël.** Sélectionner l’année, ajouter les personnes et choisir les destinataires. Sur la fiche de Léa, noter les montants promis par Maman, Papa et Moi. Une même personne peut contribuer à un cadeau et recevoir le sien.
2. **Ajouter les achats.** Pour chaque achat, saisir le libellé, le montant réellement payé, la personne qui a avancé l’argent et le destinataire. Une personne peut avancer un achat même si sa participation prévue pour ce destinataire est de 0 €. Une fiche accepte plusieurs achats et plusieurs acheteurs.
3. **Vérifier le budget par destinataire.** Afficher les participations prévues, les achats, le montant restant à offrir ou le dépassement. Le calcul se met à jour après chaque modification. Le reliquat affiché reste une estimation tant que l’utilisateur ajoute des achats.
4. **Préparer les règlements.** Pour chaque montant à offrir, choisir « Enveloppe » ou « Virement », puis désigner un proche qui remettra l’argent au destinataire. Pour chaque dépassement, indiquer qui prend en charge les euros supplémentaires. Le bilan signale les décisions encore ouvertes avant de présenter la liste finale proposée. Les règlements sont réalisés en dehors de l’app.

Le bilan regroupe les remboursements sur l’ensemble de l’édition de Noël. Chaque enveloppe ou virement au destinataire reste une ligne identifiable avec son montant et la personne chargée de le remettre. La première version suppose que les participations restent des promesses jusqu’au bilan et que les virements entre proches sont encore à faire à ce moment-là.

## Règles de calcul

- **Budget prévu d’un destinataire.** Somme des participations promises pour cette personne. Chaque participation est fixe jusqu’à ce que l’organisateur la modifie.
- **Achats.** Somme des montants déjà avancés pour ce destinataire. Une modification d’achat recalcule immédiatement l’écart.
- **Reste à offrir.** Si le budget dépasse les achats, la différence revient à ce destinataire. Elle peut représenter le budget entier si le cadeau est uniquement en argent. La somme n’est pas utilisable pour couvrir le dépassement d’un autre cadeau.
- **Dépassement.** Si les achats dépassent le budget, afficher le montant supplémentaire à financer. L’organisateur peut le répartir entre une ou plusieurs personnes. Conserver les participations initiales et vérifier que les compléments saisis couvrent exactement le dépassement. Si un achat est modifié et que les compléments ne correspondent plus, signaler la répartition à revoir et demander un nouvel ajustement.
- **Solde d’une personne.** Additionner ses avances d’achats et les sommes qu’elle est chargée de remettre aux destinataires, puis soustraire ses participations prévues et les compléments qui lui sont affectés. Un solde positif correspond à de l’argent à recevoir, un solde négatif à de l’argent à verser. Les sommes à remettre aux destinataires sont des obligations futures, affichées à part des achats avancés.
- **Remboursements.** Une fois les affectations complètes, compenser les soldes sur toute l’année choisie. Proposer des transferts qui ramènent chaque solde à zéro. Utiliser un ordre stable si plusieurs listes de transferts répondent au même bilan. Un versement à un destinataire reste distinct du remboursement d’une avance, même quand les mêmes personnes sont concernées.
- **Arrondis.** Stocker et calculer en centimes entiers. Saisir et afficher les euros selon les conventions françaises.

### Exemple de bilan

| Personne | Participation pour Léa | Achats avancés | Somme à remettre à Léa | Solde avant remboursements |
| --- | ---: | ---: | ---: | ---: |
| Maman | 40 € | 0 € | 0 € | −40 € |
| Papa | 30 € | 0 € | 0 € | −30 € |
| Moi | 30 € | 80 € | 20 € | +70 € |

Léa a un budget de 100 €, un cadeau de 80 € et 20 € à recevoir. Si je remets l’enveloppe, Maman me rembourse 40 €, Papa me rembourse 30 € et je mets 20 € dans l’enveloppe de Léa. Après les remboursements et l’enveloppe, j’ai contribué 30 €, comme prévu. Le même calcul s’applique si je choisis de virer les 20 € à Léa.

Si Papa se charge de l’enveloppe, il me verse 10 € et remet directement 20 € à Léa. Maman me rembourse toujours 40 €. L’identité de la personne chargée de remettre l’argent peut donc modifier les remboursements, même quand le prix et les participations restent identiques.

## Modifications proposées

1. Définir les données de Noël par année et écrire le calcul indépendant de l’interface. Le modèle relie les personnes, les destinataires, les participations, les achats et la manière de remettre le reliquat. Les soldes et les suggestions de remboursement sont calculés à partir de ces données.
2. Ajouter un stockage local et une sauvegarde JSON dédiés. Reprendre le fonctionnement actuel d’Expense Planner pour le chargement, l’export et la confirmation de restauration. Valider le fichier avant de remplacer les données de Noël. [Persistance et restauration actuelles](../../../src/lib/store.ts)
3. Ajouter la page `/noel` et un lien depuis le tableau de bord. Construire des fiches destinataire utilisables sur téléphone, avec des actions courtes pour noter une participation ou un achat. [Tableau de bord actuel](../../../src/components/BudgetDashboard.tsx)
4. Ajouter le bilan des règlements et les messages qui signalent un responsable manquant ou un dépassement à répartir. Vérifier les exemples de Léa, plusieurs destinataires, l’absence d’excédent, un cadeau uniquement en argent, un dépassement, les centimes et le rechargement après saisie ou restauration.
