import assert from "node:assert/strict";
import test from "node:test";
import { isBudgetEntryList } from "./budget-validation";
import { annualAmount, monthlyAverageAmount, parseBudgetAmount } from "./budget-entry";
import { formatCurrency } from "./format";
import { buildBudgetMarkdown } from "./markdown";
import { buildBudgetProjection } from "./summary";
import type { Entry } from "./types";

const historical: Entry = {
  id: "1", type: "expense", category: "Courses", label: "Pain",
  amount: 0.015, frequency: "monthly", createdAt: 1,
};

test("La projection arrondit chaque occurrence historique avant de multiplier", () => {
  const entries = [{ ...historical }];
  const summaries = buildBudgetProjection(entries);
  assert.equal(annualAmount(historical), 0.24);
  assert.equal(monthlyAverageAmount(historical), 0.02);
  assert.equal(summaries.annualSummary.expense, 0.24);
  assert.equal(summaries.monthlySummary.remaining, -0.02);
  assert.deepEqual(summaries.annualCategoryTotals.expense, [
    { category: "Courses", amount: 0.24 },
  ]);
  const markdown = buildBudgetMarkdown(summaries, "month");
  assert.ok(markdown.includes(`| Mensuel | ${formatCurrency(0.02)} | ${formatCurrency(0.02)} | ${formatCurrency(0.24)} |`));
  assert.ok(markdown.includes(`| Dépenses | Courses | ${formatCurrency(0.24)} |`));
  assert.deepEqual(entries, [historical]);
});

test("Le demi-centime décimal est arrondi vers le haut avant annualisation", () => {
  const entry = { ...historical, amount: 1.005 };
  assert.equal(buildBudgetProjection([entry]).annualSummary.expense, 12.12);
  assert.equal(annualAmount(entry), 12.12);
});

test("Le reste mensuel arrondit les déficits sans zéro négatif", () => {
  const remaining = (amount: number) =>
    buildBudgetProjection([{ ...historical, amount, frequency: "annual" }]).monthlySummary.remaining;
  assert.equal(remaining(0.05), 0);
  assert.equal(remaining(0.06), -0.01);
});

test("La validation contrôle la somme des centimes annualisés après arrondi", () => {
  const large = { ...historical, frequency: "annual", amount: 90071992547409 };
  assert.equal(isBudgetEntryList([large, { ...historical, id: "2", amount: 0.07 }]), true);
  assert.equal(isBudgetEntryList([large, { ...historical, id: "2", amount: 0.08 }]), false);
});

test("La saisie Budget accepte les décimaux et les groupements français", () => {
  for (const value of ["1 234,56", "1 234.56", "1 234,56"]) {
    assert.deepEqual(parseBudgetAmount(value), { amount: 1234.56, rounded: false });
  }
  assert.deepEqual(parseBudgetAmount("9,999"), { amount: 10, rounded: true });
  assert.deepEqual(parseBudgetAmount("1.005"), { amount: 1.01, rounded: true });
  assert.deepEqual(parseBudgetAmount("1e3"), { amount: 1000, rounded: false });
  for (const value of ["", "0x10", "0b10", "0o10", "0,001", "1e999", "1,2.3", "12 34", "Infinity"]) {
    assert.equal(parseBudgetAmount(value), null);
  }
});

test("La conversion en euros ne doit jamais altérer les centimes saisis", () => {
  assert.equal(parseBudgetAmount("90071992547409,01"), null);
  assert.equal(parseBudgetAmount("9.007199254740901e13"), null);
  assert.equal(parseBudgetAmount("0,004999999999999999999"), null);
  assert.deepEqual(parseBudgetAmount("0,005"), { amount: 0.01, rounded: true });
});
