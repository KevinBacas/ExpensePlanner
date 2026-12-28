import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { STORAGE_KEY } from "../../src/lib/constants";
import type { Entry } from "../../src/lib/types";

const rent: Entry = {
  id: "rent", type: "expense", category: "Loyer / Crédit", label: "Loyer",
  amount: 800, frequency: "monthly", createdAt: 1,
};
const insurance: Entry = {
  ...rent, id: "house", label: "Maison", category: "Assurances", frequency: "annual", amount: 600,
};

async function open(page: Page, entries: Entry[] = []) {
  await page.goto("/");
  await page.evaluate(({ key, entries }) => localStorage.setItem(key, JSON.stringify(entries)), {
    key: STORAGE_KEY, entries,
  });
  await page.reload();
}

test.use({ viewport: { width: 320, height: 568 }, hasTouch: true });

test("le premier ajout est à portée et les types restent lisibles en grand texte", async ({ page }) => {
  await open(page);
  const add = page.getByRole("button", { name: "Ajouter ma première entrée" });
  await expect(page.getByRole("button", { name: /Restaurer une sauvegarde/ })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("heading", { name: /Reste disponible/ })).toHaveCount(0);
  await expect(add).toBeInViewport({ ratio: 1 });
  await add.tap();
  const dialog = page.getByRole("dialog");
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  await page.evaluate(() => document.fonts.ready);
  await expect(dialog.getByRole("radio")).toHaveCount(3);
  for (const type of ["Revenu", "Dépense", "Épargne"]) {
    const label = dialog.getByText(type, { exact: true });
    expect(await label.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await label.tap();
    await expect(dialog.getByRole("radio", { name: type })).toBeChecked();
  }
  expect(await dialog.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
});

test("l’aperçu conserve l’arrondi, l’ajout est visible et la catégorie peut être réutilisée", async ({ page }) => {
  await open(page, [rent]);
  const add = page.getByRole("button", { name: "Ajouter une entrée" });
  await expect(add).toBeInViewport({ ratio: 1 });
  await add.tap();
  const dialog = page.getByRole("dialog");
  const amount = dialog.getByRole("textbox", { name: "Montant (€)" });
  await amount.fill("1.000");
  await expect(dialog).toContainText(/1,00\s*€/);
  await amount.fill("9,999");
  await expect(dialog).toContainText(/10,00\s*€/);
  const category = dialog.getByRole("combobox", { name: "Catégorie" });
  await category.selectOption({ label: "Créer une catégorie…" });
  await dialog.getByLabel("Nouvelle catégorie").fill("Animaux");
  await dialog.getByLabel(/Libellé/).fill("Vétérinaire");
  await dialog.getByRole("button", { name: "Ajouter", exact: true }).tap();
  await expect(dialog).toBeHidden();
  const see = page.getByText("Voir l’entrée", { exact: true });
  await expect(see).toBeVisible();
  await see.tap();
  const row = page.getByRole("button", { name: /Modifier Vétérinaire/ });
  await expect(row).toBeFocused();
  await expect(row).toBeInViewport();
  await expect(row).toContainText(/10,00/);
  await add.tap();
  await category.selectOption({ label: "Animaux" });
  await expect(category).toHaveValue("Animaux");
  await category.selectOption({ label: "Créer une catégorie…" });
  await dialog.getByLabel("Nouvelle catégorie").fill("  ANIMAUX ");
  await expect(dialog).toContainText("« Animaux » sera réutilisée");
  await dialog.getByText("Revenu", { exact: true }).tap();
  await expect(category.getByRole("option", { name: "Animaux" })).toHaveCount(0);
});

test("changer de type conserve chaque catégorie en cours de saisie", async ({ page }) => {
  await open(page, [rent]);
  await page.getByRole("button", { name: "Ajouter une entrée" }).tap();
  const dialog = page.getByRole("dialog");
  const category = dialog.getByRole("combobox", { name: "Catégorie" });
  const custom = dialog.getByLabel("Nouvelle catégorie");
  await category.selectOption({ label: "Créer une catégorie…" });
  await custom.fill("Animaux");
  await dialog.getByText("Revenu", { exact: true }).tap();
  await category.selectOption({ label: "Créer une catégorie…" });
  await custom.fill("Redevances");
  await dialog.getByText("Dépense", { exact: true }).tap();
  await expect(custom).toHaveValue("Animaux");
  await dialog.getByText("Revenu", { exact: true }).tap();
  await expect(custom).toHaveValue("Redevances");
});

test("un brouillon de catégorie dans un autre type est protégé à la fermeture", async ({ page }) => {
  await open(page, [rent]);
  await page.getByRole("button", { name: "Ajouter une entrée" }).tap();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("Revenu", { exact: true }).tap();
  await dialog.getByLabel("Catégorie", { exact: true }).selectOption({ label: "Créer une catégorie…" });
  await dialog.getByLabel("Nouvelle catégorie").fill("Redevances");
  await dialog.getByText("Dépense", { exact: true }).tap();
  await page.keyboard.press("Escape");
  await dialog.getByRole("button", { name: "Continuer la modification" }).click();
  await dialog.getByText("Revenu", { exact: true }).tap();
  await expect(dialog.getByLabel("Nouvelle catégorie")).toHaveValue("Redevances");
});

test("une catégorie prédéfinie masquée est protégée jusqu’au retour au choix initial", async ({ page }) => {
  await open(page, [rent]);
  await page.getByRole("button", { name: "Ajouter une entrée" }).tap();
  const dialog = page.getByRole("dialog");
  const income = dialog.getByText("Revenu", { exact: true });
  const expense = dialog.getByText("Dépense", { exact: true });
  const category = dialog.getByLabel("Catégorie", { exact: true });
  await income.tap();
  const initial = await category.inputValue();
  await category.selectOption({ label: "Prime" });
  await expense.tap();
  await page.keyboard.press("Escape");
  await dialog.getByRole("button", { name: "Continuer la modification" }).click();
  await income.tap();
  await expect(category).toHaveValue("Prime");
  await category.selectOption(initial);
  await expense.tap();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("changer de type puis revenir à la dépense conserve sa catégorie enregistrée", async ({ page }) => {
  await open(page, [insurance]);
  await page.getByRole("button", { name: /Modifier Maison/ }).tap();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("Épargne", { exact: true }).tap();
  await dialog.getByText("Dépense", { exact: true }).tap();
  await expect(dialog.getByRole("radio", { name: "Dépense" })).toBeChecked();
  await expect(dialog.getByRole("combobox", { name: "Catégorie" })).toHaveValue("Assurances");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("annuler un ajout depuis Année conserve la projection et rend le focus au bouton", async ({ page }) => {
  await open(page, [insurance]);
  const year = page.getByRole("button", { name: "Année", exact: true });
  const add = page.getByRole("button", { name: "Ajouter une entrée" });
  await year.press("Enter");
  await add.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(add).toBeFocused();
  await expect(year).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: /Assurances/ })).toBeVisible();
});

test("un filtre vide permet d’ajouter directement une entrée du type choisi", async ({ page }) => {
  await open(page, [rent]);
  for (const [filter, action, type] of [
    ["Revenus", "Ajouter un revenu", "Revenu"],
    ["Épargne", "Ajouter une épargne", "Épargne"],
  ]) {
    const option = page.getByRole("button", { name: filter, exact: true });
    await option.tap();
    const add = page.getByRole("button", { name: action });
    await expect(add).toBeVisible();
    await add.tap();
    await expect(page.getByRole("radio", { name: type })).toBeChecked();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(option).toHaveAttribute("aria-pressed", "true");
  }
});

test("une catégorie annuelle ouvre ses entrées et le retour retrouve la projection et le filtre", async ({ page }) => {
  await open(page, [rent, insurance]);
  const filter = page.getByRole("button", { name: "Revenus", exact: true });
  const year = page.getByRole("button", { name: "Année", exact: true });
  const month = page.getByRole("button", { name: "Mois type", exact: true });
  await filter.tap();
  await year.tap();
  await month.tap();
  await expect(filter).toHaveAttribute("aria-pressed", "true");
  await year.tap();
  const detail = page.getByRole("button", { name: /Assurances/ });
  await detail.tap();
  await expect(page.getByRole("button", { name: /Modifier Maison/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Modifier Loyer/ })).toHaveCount(0);
  await page.getByRole("button", { name: /Modifier Maison/ }).tap();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Montant (€)").fill("601");
  await dialog.getByRole("button", { name: "Enregistrer" }).tap();
  await expect(dialog).toBeHidden();
  await page.getByText(/Retour à la projection/).tap();
  await expect(detail).toBeFocused();
  await month.tap();
  await expect(filter).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: /Modifier Loyer/ })).toHaveCount(0);
});

test("le focus revient à la restauration après annulation au clavier", async ({ page }) => {
  await open(page, [rent]);
  const restore = page.getByRole("button", { name: /Restaurer le budget/ });
  const chooser = page.waitForEvent("filechooser");
  await restore.click();
  await (await chooser).setFiles({
    name: "budget.json", mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ version: 1, entries: [insurance] })),
  });
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(restore).toBeFocused();
  await expect(page.getByRole("button", { name: /Modifier Loyer/ })).toBeVisible();
});

test("la saisie refuse un format non décimal et enregistre le demi-centime affiché", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Ajouter ma première entrée" }).click();
  const dialog = page.getByRole("dialog");
  const amount = dialog.getByLabel("Montant (€)");
  await amount.fill("0x10");
  await amount.press("Enter");
  await expect(amount).toHaveAttribute("aria-invalid", "true");
  await expect(amount).toBeFocused();
  await amount.fill("1,005");
  await expect(dialog).toContainText(/arrondi.*1,01/);
  await amount.press("Enter");
  await expect(dialog).toBeHidden();
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), STORAGE_KEY);
  expect(saved[0].amount).toBe(1.01);
});

test("un montant historique reste exact à la modification et dans la sauvegarde", async ({ page }) => {
  await open(page, [{ ...rent, amount: 0.015 }]);
  await page.getByRole("button", { name: /Modifier Loyer/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText(/0,015\s*€/);
  await dialog.getByLabel(/Libellé/).fill("Nouveau loyer");
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await expect(dialog).toBeHidden();
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), STORAGE_KEY);
  expect(saved[0].amount).toBe(0.015);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: /Sauvegarder le budget/ }).click();
  const path = await (await download).path();
  expect(JSON.parse(await readFile(path, "utf8")).entries[0].amount).toBe(0.015);
  await page.getByRole("button", { name: "Année", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Dépenses · 0,24/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Loyer .*0,24/ })).toBeVisible();
  const exported = page.waitForEvent("download");
  await page.getByRole("button", { name: /Markdown/ }).click();
  const markdown = await readFile(await (await exported).path(), "utf8");
  expect(markdown).toContain("| Dépenses | 0,24");
  expect(markdown).toContain("| Dépenses | Loyer / Crédit | 0,24");
});

test("la confirmation mène à la dernière des 101 entrées", async ({ page }) => {
  await open(page, Array.from({ length: 100 }, (_, i) => ({ ...rent, id: String(i) })));
  await page.getByRole("button", { name: "Ajouter une entrée" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Montant (€)").fill("1e3");
  await expect(dialog).toContainText(/1\s*000,00/);
  await dialog.getByLabel(/Libellé/).fill("Internet");
  await dialog.getByRole("button", { name: "Ajouter", exact: true }).click();
  await expect(page.getByText("Voir l’entrée")).toBeInViewport();
  await page.getByText("Voir l’entrée").click();
  const target = page.getByRole("button", { name: /Modifier Internet/ });
  await expect(target).toBeFocused();
  await expect(target).toBeInViewport();
});
