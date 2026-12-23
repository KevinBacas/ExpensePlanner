import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import type { ChristmasEdition } from "../../src/lib/christmas/types";

const key = "couple-expense-preview:christmas:v1";
const people = [
  { id: "lea", name: "Léa" },
  { id: "papa", name: "Papa" },
  { id: "noe", name: "Noé" },
];

async function openChristmas(page: Page, edition: ChristmasEdition) {
  await page.goto("/noel");
  await page.evaluate(({ key, edition }) => localStorage.setItem(key, JSON.stringify({ format: "expense-planner/christmas", version: 2, editions: [edition] })), { key, edition });
  await page.reload();
}

async function storedEdition(page: Page): Promise<ChristmasEdition> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "{}").editions[0], key);
}

test("un auto-financement historique est signalé, exportable et bloque le bilan", async ({ page }) => {
  const data: ChristmasEdition = {
    year: 2026, people,
    recipients: [{ personId: "lea", pledges: [{ personId: "lea", cents: 1000 }, { personId: "papa", cents: 1000 }], purchases: [{ id: "gift", label: "Livre", payments: [{ personId: "papa", cents: 1000 }] }], overrunShares: [], delivery: null }],
  };
  await openChristmas(page, data);
  await expect(page.getByText(/anomalie|propre cadeau/i).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Sauvegarder Noël" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Virements entre proches" })).toHaveCount(0);
  expect((await storedEdition(page)).recipients[0].pledges).toEqual(data.recipients[0].pledges);
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Sauvegarder Noël" }).click();
  const download = await downloadPromise;
  const backup = JSON.parse(await readFile(await download.path(), "utf8"));
  expect(backup.editions[0].recipients[0].pledges).toEqual(data.recipients[0].pledges);
  await page.getByRole("button", { name: "Retirer la participation historique" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Retirer la ligne" }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole("heading", { name: "Virements entre proches" })).toBeVisible();
  expect((await storedEdition(page)).recipients[0].pledges).toEqual([{ personId: "papa", cents: 1000 }]);
});

test("le retrait confirmé d’une personne préserve les avances des autres acheteurs", async ({ page }) => {
  const data: ChristmasEdition = {
    year: 2026, people,
    recipients: [
      { personId: "lea", pledges: [{ personId: "papa", cents: 4000 }], purchases: [{ id: "a", label: "Livre", payments: [{ personId: "papa", cents: 3000 }] }], overrunShares: [], delivery: { method: "envelope", paidById: "papa" } },
      { personId: "noe", pledges: [{ personId: "papa", cents: 4000 }, { personId: "lea", cents: 2000 }], purchases: [{ id: "b", label: "Jeu", payments: [{ personId: "papa", cents: 3000 }, { personId: "lea", cents: 2000 }] }], overrunShares: [], delivery: { method: "envelope", paidById: "lea" } },
    ],
  };
  await openChristmas(page, data);
  await page.getByText(/Gérer les personnes/).click();
  await page.getByRole("button", { name: "Retirer Léa" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("Fiche entière de Léa")).toBeVisible();
  await expect(dialog).toContainText(/Papa · 30,00/);
  await expect(dialog).toContainText(/seules les avances de Léa seront retirées/);
  await expect(dialog).toContainText(/Jeu · 20,00.*achat partagé conservé/);
  await expect(dialog.getByText(/Noé/).first()).toBeVisible();
  await expect(dialog.getByText(/20,00|20 €/).first()).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Sauvegarder Noël avant le retrait" }).click();
  const download = await downloadPromise;
  const backup = JSON.parse(await readFile(await download.path(), "utf8"));
  expect(backup.editions).toEqual([data]);
  expect(await storedEdition(page)).toEqual(data);
  await dialog.getByRole("button", { name: "Retirer la personne", exact: true }).click();
  await expect(dialog).not.toBeVisible();
  expect(await storedEdition(page)).toEqual({
    year: 2026, people: people.slice(1),
    recipients: [{ personId: "noe", pledges: [{ personId: "papa", cents: 4000 }], purchases: [{ id: "b", label: "Jeu", payments: [{ personId: "papa", cents: 3000 }] }], overrunShares: [], delivery: null }],
  });
  await expect(page.getByText(/remise à organiser/i)).toBeVisible();
});
