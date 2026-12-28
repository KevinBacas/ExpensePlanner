# Arrondir le montant de chaque occurrence avant la projection

Une entrée mensuelle historique de 0,015 € donnait 0,24 € dans la synthèse annuelle et 0,18 € dans le détail par catégorie. Pour que le total se vérifie à partir des entrées, la projection applique le même arrondi au centime à chaque occurrence avant de multiplier par la fréquence. Un demi-centime est arrondi vers le haut pour ces montants positifs.

La synthèse, le détail et le résumé Markdown utilisent la même projection. Pour cette entrée, ils comptent donc douze fois 0,02 €, soit 0,24 € sur l’année. La moyenne mensuelle d’une entrée annuelle ou ponctuelle se calcule après l’annualisation.

La valeur historique de 0,015 € est conservée dans le budget et sa sauvegarde tant que le montant reste inchangé, conformément à [l’ADR 0004](0004-ecritures-budget-coordonnees.md). Une nouvelle saisie enregistre le montant arrondi affiché. Les règlements de Noël restent indépendants.
