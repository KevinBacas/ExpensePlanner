import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import type { Entry } from "../../src/lib/types";

const key = "couple-expense-preview:entries:v2";
const initial: Entry[] = [
  { id: "rent", type: "expense", category: "Loyer / Crédit", label: "Loyer", amount: 500, frequency: "monthly", createdAt: 1 },
  { id: "insurance", type: "expense", category: "Assurances", label: "Assurance", amount: 60, frequency: "monthly", createdAt: 2 },
];

async function openBudget(page: Page, raw = JSON.stringify(initial)) {
  await page.goto("/");
  await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), { key, raw });
  await page.reload();
}

async function storedEntries(page: Page): Promise<Entry[]> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "[]"), key);
}

async function editAmount(page: Page, label: string, amount: string) {
  await page.getByRole("button", { name: new RegExp(`Modifier ${label}`) }).click();
  await page.getByRole("dialog").getByRole("textbox", { name: "Montant (€)" }).fill(amount);
}

async function submitEdit(page: Page) {
  await page.getByRole("dialog").getByRole("button", { name: "Enregistrer", exact: true }).click();
}

function amounts(entries: Entry[]) {
  return Object.fromEntries(entries.map(({ id, amount }) => [id, amount]));
}

test("deux onglets fusionnent les modifications de deux entrées différentes", async ({ page, context }) => {
  await openBudget(page);
  const second = await context.newPage();
  await second.goto("/");
  await editAmount(page, "Loyer", "510");
  await editAmount(second, "Assurance", "65");

  await Promise.all([submitEdit(page), submitEdit(second)]);
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(second.getByRole("dialog")).not.toBeVisible();
  await expect.poll(async () => amounts(await storedEntries(page))).toEqual({ rent: 510, insurance: 65 });
  await expect(page.getByRole("button", { name: /Modifier Assurance/ })).toContainText(/65,00/);
});

test("un conflit sur la même entrée conserve la saisie et demande une décision", async ({ page, context }) => {
  await openBudget(page);
  const second = await context.newPage();
  await second.goto("/");
  await editAmount(page, "Loyer", "510");
  await editAmount(second, "Loyer", "520");

  await submitEdit(page);
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await submitEdit(second);
  const dialog = second.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/510,00|510 €/).first()).toBeVisible();
  await expect.poll(async () => amounts(await storedEntries(second))).toEqual({ rent: 510, insurance: 60 });
  await dialog.getByRole("button", { name: "Appliquer ma version" }).click();
  await expect(dialog).not.toBeVisible();
  await expect.poll(async () => amounts(await storedEntries(page))).toEqual({ rent: 520, insurance: 60 });
});

test("un échec d'écriture garde le budget enregistré et le formulaire", async ({ page }) => {
  await openBudget(page);
  await page.evaluate((key) => {
    const original = Storage.prototype.setItem;
    const flags = window as Window & { failBudgetWrite?: boolean };
    flags.failBudgetWrite = true;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && flags.failBudgetWrite) throw new DOMException("Test volontaire", "QuotaExceededError");
      original.call(this, name, value);
    };
  }, key);
  await editAmount(page, "Loyer", "550");
  await submitEdit(page);
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("textbox", { name: "Montant (€)" })).toHaveValue("550");
  await expect(dialog.getByRole("alert").first()).toBeVisible();
  expect(amounts(await storedEntries(page))).toEqual({ rent: 500, insurance: 60 });
  await dialog.getByRole("button", { name: "Fermer", exact: true }).click();
  await expect(dialog.getByRole("heading", { name: "Abandonner la modification ?" })).toBeVisible();
  await dialog.getByRole("button", { name: "Continuer la modification" }).click();
  await expect(dialog.getByRole("textbox", { name: "Montant (€)" })).toHaveValue("550");
  await page.evaluate(() => { (window as Window & { failBudgetWrite?: boolean }).failBudgetWrite = false; });
  await submitEdit(page);
  await expect(dialog).not.toBeVisible();
  expect(amounts(await storedEntries(page))).toEqual({ rent: 550, insurance: 60 });
});

test("un budget corrompu est téléchargeable tel quel et peut être restauré", async ({ page }) => {
  const raw = '[null, {"ancienne":"donnée"}]';
  await openBudget(page, raw);
  await expect(page.getByText(/données.*(illisibles|invalides)|budget.*(illisible|invalide)/i).first()).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Télécharger les données brutes/i }).click();
  const download = await downloadPromise;
  expect(await readFile(await download.path(), "utf8")).toBe(raw);
  await page.locator('input[type="file"]').setInputFiles({
    name: "budget-sauvegarde.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ version: 1, entries: initial })),
  });
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /Remplacer et restaurer|Confirmer la restauration/ }).click();
  await expect(dialog).not.toBeVisible();
  expect(await storedEntries(page)).toEqual(initial);
  await expect(page.getByRole("button", { name: "Ajouter une entrée" })).toBeVisible();
});

test("une lecture de sauvegarde tardive laisse la modification en cours au premier plan", async ({ page }) => {
  await openBudget(page);
  await page.evaluate(() => {
    const read = File.prototype.text;
    File.prototype.text = async function () {
      await new Promise<void>(resolve => window.addEventListener("finish-file", () => resolve(), { once: true }));
      return read.call(this);
    };
  });
  await page.locator('input[type="file"]').setInputFiles({
    name: "vide.json", mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ version: 1, entries: [] })),
  });
  await expect(page.getByText("Lecture en cours…")).toBeVisible();
  await editAmount(page, "Loyer", "550");
  await page.evaluate(() => window.dispatchEvent(new Event("finish-file")));
  await expect(page.getByText("Lecture en cours…")).toHaveCount(0);
  await expect(page.locator("dialog[open]")).toHaveCount(1);
  const amount = page.getByRole("textbox", { name: "Montant (€)" });
  await expect(amount).toBeFocused();
  await expect(amount).toHaveValue("550");
});

test("une sauvegarde vide annonce les entrées qui seront supprimées avant confirmation", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openBudget(page);
  const name = "budget-" + "2026".repeat(12) + ".json";
  await page.locator('input[type="file"]').setInputFiles({
    name, mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ version: 1, entries: [] })),
  });
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText(name);
  await expect(dialog).toContainText("2 entrées");
  await expect(dialog).toContainText(/sauvegarde est vide/i);
  await expect(dialog.getByRole("button", { name: "Annuler" })).toBeFocused();
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  expect(await storedEntries(page)).toEqual(initial);
});

test("une réinitialisation signale le budget restauré entre-temps dans un autre onglet", async ({ page, context }) => {
  await openBudget(page, "données illisibles");
  await page.getByRole("button", { name: "Réinitialiser le budget" }).click();
  const other = await context.newPage();
  await openBudget(other);
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Confirmer la réinitialisation" }).click();
  await expect(dialog.getByRole("alert")).toContainText("changé");
  await expect(dialog).toContainText("2 entrées");
  await expect(dialog.getByRole("button", { name: "Télécharger le budget actuel" })).toBeVisible();
  await dialog.getByRole("button", { name: "Annuler" }).click();
  expect(await storedEntries(page)).toEqual(initial);
});

test("une restauration qui ferait disparaître une modification concurrente demande une nouvelle confirmation", async ({ page, context }) => {
  await openBudget(page);
  const second = await context.newPage();
  await second.goto("/");
  const backup = [initial[0]];
  await page.locator('input[type="file"]').setInputFiles({
    name: "budget-sauvegarde.json", mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ version: 1, entries: backup })),
  });
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await editAmount(second, "Assurance", "70");
  await submitEdit(second);
  await expect(second.getByRole("dialog")).not.toBeVisible();
  await dialog.getByRole("button", { name: /Remplacer et restaurer|Confirmer la restauration/ }).click();
  await expect(dialog).toBeVisible();
  await expect.poll(async () => amounts(await storedEntries(page))).toEqual({ rent: 500, insurance: 70 });
  await expect(dialog.getByText(/changé|actualisé|nouvelle confirmation/i).first()).toBeVisible();
  await dialog.getByRole("button", { name: /Remplacer et restaurer|Confirmer la restauration/ }).click();
  await expect(dialog).not.toBeVisible();
  expect(await storedEntries(page)).toEqual(backup);
});


test("la recréation d’une entrée supprimée demande une action explicite", async ({ page, context }) => {
  await openBudget(page);
  const second = await context.newPage();
  await second.goto("/");
  await editAmount(second, "Loyer", "520");
  await page.getByRole("button", { name: /Modifier Loyer/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Supprimer", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Supprimer l’entrée" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await submitEdit(second);
  const dialog = second.getByRole("dialog");
  await expect(dialog.getByText(/entrée a été supprimée/)).toBeVisible();
  expect(await storedEntries(page)).toEqual([initial[1]]);
  await dialog.getByRole("button", { name: "Créer une nouvelle entrée" }).click();
  await expect(dialog).not.toBeVisible();
  const saved = await storedEntries(page);
  expect(saved).toHaveLength(2);
  const recreated = saved.find((entry) => entry.label === "Loyer");
  expect(recreated?.id).not.toBe("rent");
  expect(recreated?.amount).toBe(520);
});

test("un navigateur sans Web Locks garde la consultation et les exports", async ({ page, context }) => {
  await context.addInitScript(() => {
    Object.defineProperty(navigator, "locks", { configurable: true, value: undefined });
  });
  await openBudget(page);
  await expect(page.getByText(/écriture sécurisée est indisponible/i)).toBeVisible();
  await expect(page.getByRole("button", { name: "Sauvegarder le budget" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Restaurer le budget" })).toBeDisabled();
  const add = page.getByRole("button", { name: "Ajouter une entrée" });
  if (await add.count()) await expect(add).toBeDisabled();
  expect(await storedEntries(page)).toEqual(initial);
});


test("une corruption depuis un autre onglet laisse la saisie ouverte et permet la récupération", async ({ page, context }) => {
  await openBudget(page);
  const second = await context.newPage();
  await second.goto("/");
  await editAmount(page, "Loyer", "560");
  await second.evaluate((key) => localStorage.setItem(key, "[null]"), key);
  const dialog = page.getByRole("dialog", { name: "Modifier l’entrée" });
  await expect(dialog.getByRole("textbox", { name: "Montant (€)" })).toHaveValue("560");
  await expect(dialog.getByText(/données du budget sont illisibles/i)).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Enregistrer", exact: true })).toBeDisabled();
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "budget-sauvegarde.json", mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ version: 1, entries: initial })),
  });
  const restore = page.getByRole("dialog", { name: "Restaurer le budget" });
  await expect(restore).toBeVisible();
  await restore.getByRole("button", { name: "Remplacer et restaurer" }).click();
  await expect(restore).not.toBeVisible();
  await expect(dialog.getByRole("textbox", { name: "Montant (€)" })).toHaveValue("560");
  await expect(dialog.getByRole("button", { name: "Enregistrer", exact: true })).toBeEnabled();
  await submitEdit(page);
  await expect(dialog).not.toBeVisible();
  expect(amounts(await storedEntries(page))).toEqual({ rent: 560, insurance: 60 });
});
