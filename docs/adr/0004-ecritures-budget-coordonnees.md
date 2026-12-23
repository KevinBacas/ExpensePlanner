# Enregistrer le budget avant de publier une modification

Le 23 décembre 2026, nous avons choisi de conserver le budget enregistré comme référence des vues et de garder une saisie en cours dans son formulaire jusqu'à ce que son écriture réussisse. Les onglets fusionnent les modifications qui concernent des entrées distinctes sous un verrou partagé, demandent une décision explicite pour les conflits sur une même entrée et reconfirment tout remplacement du budget complet si les données ont changé. Ce choix protège les données locales tout en permettant de travailler depuis plusieurs onglets.

## Conséquences

- Les navigateurs qui ne disposent pas du mécanisme nécessaire à l'écriture coordonnée permettent la consultation et l'export.
- Les données illisibles sont conservées et téléchargeables pendant la récupération. Les données historiques calculables gardent leur valeur exacte.
- Les saisies en attente restent dans le formulaire et les modifications conflictuelles sont résolues par l'utilisateur avant toute écriture.

Référence de conception — [Persistance du budget personnel](../superpowers/specs/2026-12-23-budget-persistence-design.md).
