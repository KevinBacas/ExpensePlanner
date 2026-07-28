export type EntryType = "income" | "expense" | "saving";

export type Frequency = "monthly" | "annual" | "one-time";

export interface Entry {
  id: string;
  type: EntryType;
  category: string;
  label: string;
  amount: number; // Toujours positif, en euros, pour une occurrence
  frequency: Frequency;
  createdAt: number;
}

export interface EntryInput {
  type: EntryType;
  category: string;
  label: string;
  amount: number;
  frequency: Frequency;
}

/** Résumé chiffré (mensuel ou annuel) réparti par type. */
export interface Summary {
  income: number;
  expense: number;
  saving: number;
  remaining: number; // income - expense - saving
}

/** Total agrégé pour une catégorie donnée. */
export interface CategoryTotal {
  category: string;
  amount: number;
}
