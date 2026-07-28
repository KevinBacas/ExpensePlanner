import type { EntryType, Frequency } from "./types";

export const TYPE_LABELS: Record<EntryType, string> = {
  income: "Revenu",
  expense: "Dépense",
  saving: "Épargne",
};

export const TYPE_PLURAL_LABELS: Record<EntryType, string> = {
  income: "Revenus",
  expense: "Dépenses",
  saving: "Épargne",
};

export const FREQUENCY_LABELS: Record<Frequency, string> = {
  monthly: "Mensuel",
  annual: "Annuel",
  "one-time": "Ponctuel",
};

/** Courte description de ce que représente chaque fréquence sur l'année. */
export const FREQUENCY_HINTS: Record<Frequency, string> = {
  monthly: "Chaque mois (× 12 sur l'année)",
  annual: "Une fois par an",
  "one-time": "Une seule fois dans l'année",
};

/** Nombre d'occurrences sur une année selon la fréquence. */
export const FREQUENCY_ANNUAL_FACTOR: Record<Frequency, number> = {
  monthly: 12,
  annual: 1,
  "one-time": 1,
};

// Catégories proposées par défaut pour chaque type d'entrée.
export const DEFAULT_CATEGORIES: Record<EntryType, string[]> = {
  income: ["Salaire", "Prime", "Aide / Allocation", "Remboursement", "Autre"],
  expense: [
    "Loyer / Crédit",
    "Charges & Énergie",
    "Courses",
    "Transport",
    "Abonnements",
    "Santé",
    "Assurances",
    "Impôts",
    "Autre",
  ],
  saving: ["Vacances", "Travaux", "Loisirs", "Épargne de précaution", "Projet", "Autre"],
};

export const STORAGE_KEY = "couple-expense-preview:entries:v2";
