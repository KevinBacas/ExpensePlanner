# Fiabiliser la persistance et la récupération des éditions de Noël

Un organisateur peut consulter le bilan dans un onglet et saisir un achat dans un autre. Un contrôle limité à l’écriture laisse alors des virements périmés à l’écran et permet de télécharger une sauvegarde incomplète. Le 23 décembre 2026, nous avons décidé de vérifier aussi la fraîcheur des données en consultation et avant tout téléchargement des éditions.

## Décisions

- **Changement dans un autre onglet.** Actualiser le bilan avec les données enregistrées. Si une saisie ou une confirmation repose sur l’ancienne version, la préserver, signaler le conflit et suspendre les règlements périmés. Refuser toute écriture fondée sur cette version. L’organisateur décide de l’abandon de la saisie avant de reprendre sur les données actualisées. Une confirmation de retrait périmée ne vaut jamais pour un nouvel aperçu.
- **Écritures.** Dans les navigateurs qui exposent Web Locks, les onglets prennent un verrou exclusif propre à Noël pendant la vérification et l’écriture. Sans cette API, conserver la vérification de la valeur stockée juste avant chaque écriture. Elle détecte une version déjà modifiée, mais ne rend pas deux écritures simultanées atomiques.
- **Récupération.** Quand le contenu local est lisible mais invalide, permettre de le télécharger tel quel avant de restaurer une sauvegarde valide ou de réinitialiser explicitement l’ensemble des éditions de Noël. Tout remplacement demande confirmation et vérification de la version examinée. Si le navigateur empêche la lecture, proposer une nouvelle tentative et bloquer le remplacement. Une anomalie de financement historique reste un cas métier traitable dans l’édition selon l’[ADR 0005](0005-anomalies-financement-noel.md).
- **Saisie.** Un échec d’enregistrement laisse le formulaire et les valeurs disponibles. Fermer un formulaire modifié demande une confirmation d’abandon. Une navigation qui risque de perdre la saisie déclenche l’avertissement du navigateur lorsqu’il est disponible.

## Portée

Les éditions restent locales et leur sauvegarde JSON reste indépendante du budget selon l’[ADR 0002](0002-persistance-locale-et-sauvegardes.md). Une modification de personne peut toucher plusieurs cadeaux, avances et remises à la fois. Nous écartons donc la fusion automatique des éditions. La fusion par entrée de l’[ADR 0004](0004-ecritures-budget-coordonnees.md) reste propre au budget personnel. La confirmation unique prévue par l’[ADR 0006](0006-retrait-personne-noel-confirme.md) reste en vigueur.
