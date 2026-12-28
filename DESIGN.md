---
name: Expense Planner
description: Pin et ivoire, tableaux de budget et de règlements en français
colors:
  accent: "#254e40"
  canvas: "#f3f4ec"
  surface: "#fffef8"
  ink: "#202b25"
  danger: "#8a3b31"
  on-accent: "#ffffff"
typography:
  headline:
    fontFamily: "Geist, Arial, Helvetica, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 600
    letterSpacing: "-0.06em"
  label:
    fontFamily: "Geist, Arial, Helvetica, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
rounded:
  lg: "8px"
  xl: "12px"
  2xl: "16px"
spacing:
  sm: "12px"
  md: "16px"
  lg: "20px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.lg}"
  button-secondary:
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.lg}"
  period:
    rounded: "{rounded.xl}"
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
---

# Design System: Expense Planner

## Overview

**Creative North Star: "Pin et ivoire"**

Un montant se lit avec sa période et son libellé. Sur les deux écrans, l’action courante se repère rapidement et la personne peut remonter du total au détail sans perdre sa place.

**Key Characteristics**
- Surfaces claires et contours fins.
- Montants lisibles et libellés explicites.
- Actions accessibles au pouce et au clavier.

## Colors

Les rôles `budget-*` de [globals.css](src/app/globals.css) déclinent la palette claire ci-dessus en thème sombre selon `prefers-color-scheme`.

- Associer `accent` à `on-accent` sur l’action principale.
- Sur fond `canvas`, poser les panneaux `surface`. Utiliser `ink` pour la lecture, `muted` pour le contexte, `line` pour les séparations et `control` pour les champs.
- Revenus en vert, dépenses en terre cuite, épargne en bleu pétrole. Réserver `danger` aux erreurs et actions destructrices.

## Typography

Geist. Le titre passe de 36 à 56 px à partir de 640 px de largeur. Actions et libellés de 14 px en graisse 500 ou 600, champs mobiles de 16 px. Aligner les montants avec leur unité.

## Layout

Centrer dans 72 rem avec 20 px de marge intérieure horizontale, puis 32 px dès 640 px. À 320 px, laisser les actions passer à la ligne.

## Elevation & Depth

Séparer les sections par le fond et les bordures. Les dialogues utilisent `shadow-xl` et un voile vert sombre de 60 %.

## Shapes

Rayons de 8 px pour les champs, 8 ou 12 px pour les boutons, 16 px pour les panneaux et dialogues.

## Components

- **Actions** — Hauteur minimale de 44 px, fond renforcé au survol, contour de focus de 2 px décalé de 3 px. Atténuer les actions indisponibles.
- **Champs** — Associer libellé et erreur au champ. Conserver la saisie après erreur. Réutiliser les [styles Noël](src/components/christmas/ui.ts).
- **Dialogues** — Marge latérale minimale de 1 rem, largeur maximale de 32 rem et défilement interne. Protéger les brouillons et restituer le focus.
- **Navigation** — Marquer la sélection à l’écran et dans le balisage. Préserver les filtres au retour. Proposer une action si la liste est vide.

## Do's and Don'ts

### Do
- **Do** Vérifier les deux thèmes, les noms longs et les montants à plusieurs chiffres.
- **Do** Afficher la période près du montant et indiquer comment résoudre une erreur.

### Don't
- **Don't** Distinguer une dépense ou une erreur par la couleur seule.
- **Don't** Tronquer un montant pour faire tenir une rangée.
