import type { Metadata } from "next";
import { ChristmasDashboard } from "@/components/ChristmasDashboard";

export const metadata: Metadata = {
  title: "Cadeaux de Noël | Expense Planner",
  description: "Prépare les budgets cadeaux et calcule les remboursements de Noël.",
};

export default function ChristmasPage() {
  return <ChristmasDashboard />;
}
