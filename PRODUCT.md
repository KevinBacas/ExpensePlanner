# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Une personne prépare son budget personnel et veut savoir ce qu’il lui reste après les dépenses et l’épargne. Pour Noël, une personne organise les cadeaux de ses proches et doit expliquer à chacun ce qu’il avance, reçoit ou rembourse.

## Product Purpose

Sur `/`, partir de montants et de fréquences pour comprendre un mois type et la projection annuelle. Sur `/noel`, passer des engagements et achats d’une édition à un bilan des règlements que l’on peut vérifier. Dans les deux espaces, la personne doit pouvoir retrouver l’origine d’un montant et corriger une erreur.

## Operating Context

L’application se consulte sur téléphone et ordinateur. Les données restent dans le navigateur. Les onglets d’un même navigateur peuvent afficher des versions différentes pendant une saisie. Le transfert vers un autre navigateur passe par une sauvegarde JSON de l’espace concerné.

## Capabilities and Constraints

- **Budget** — Distinguer une moyenne mensuelle d’une échéance réelle. Le résumé Markdown sert à la lecture. La sauvegarde JSON permet une restauration.
- **Noël** — Séparer les éditions, distinguer la participation prévue de l’avance réelle et les remboursements des versements aux destinataires. Un bilan incomplet indique ce qui reste à corriger.
- **Persistance** — Respecter les [décisions de stockage](docs/adr/0002-persistance-locale-et-sauvegardes.md) et les protections distinctes de chaque espace. Une réinitialisation de Noël préserve le budget.

## Brand Commitments

Employer le français et le tutoiement. Utiliser les termes du [glossaire](GLOSSARY.md). Exprimer chaque erreur en langage courant avec une action de reprise réalisable.

## Product Principles

- Rendre le résultat vérifiable depuis son détail.
- Préserver les saisies lors des erreurs et des conflits.
- Montrer les conséquences d’un remplacement ou d’un retrait avant confirmation.
- Donner la priorité au parcours mobile puis vérifier l’usage sur ordinateur.

## Accessibility & Inclusion

Permettre les mêmes tâches au clavier et au toucher. Garder les montants, champs et confirmations compréhensibles avec du texte agrandi, des noms longs ou sans perception de la couleur.
