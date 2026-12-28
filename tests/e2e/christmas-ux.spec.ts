import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { serializeChristmasBackup } from "../../src/lib/christmas/backup";
import { CHRISTMAS_STORAGE_KEY as key } from "../../src/lib/christmas/store";
import type { ChristmasEdition } from "../../src/lib/christmas/types";
import { STORAGE_KEY as budgetKey } from "../../src/lib/constants";

const edition: ChristmasEdition = {
  year: 2026,
  people: [{ id: "lea", name: "Léa" }, { id: "noe", name: "Noé" }, { id: "zoe", name: "Zoé" }],
  recipients: [{
    personId: "lea",
    pledges: [{ personId: "noe", cents: 8000 }],
    purchases: [{ id: "gift", label: "Concert", payments: [{ personId: "zoe", cents: 6000 }] }],
    overrunShares: [],
    delivery: { method: "envelope", paidById: "noe" },
  }],
};

async function open(page: Page, raw = serializeChristmasBackup([edition])) {
  await page.goto("/noel");
  await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), { key, raw });
  await page.reload();
}

async function startPurchase(page: Page) {
  await page.getByRole("button", { name: /Ajouter un achat.*Léa/ }).click();
  const dialog = page.getByRole("dialog", { name: /Achat pour Léa/ });
  await dialog.getByLabel("Libellé de l’achat").fill("Livre");
  await dialog.getByRole("checkbox", { name: "Léa" }).check();
  await dialog.getByRole("textbox", { name: /payé par Léa/ }).fill("30");
  return dialog;
}

async function download(page: Page, name: RegExp) {
  const wait = page.waitForEvent("download");
  await page.getByRole("button", { name }).click();
  return readFile(await (await wait).path(), "utf8");
}

test.use({ viewport: { width: 390, height: 844 } });

test("un nouvel achat actualise aussi les règlements et la sauvegarde du second onglet", async ({ page, context }) => {
  await open(page);
  const second = await context.newPage();
  await second.goto("/noel");
  const transfers = second.getByRole("heading", { name: "Virements entre proches" });
  await expect(transfers).toBeVisible();
  const dialog = await startPurchase(page);
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await expect(dialog).toBeHidden();
  await expect(transfers).toHaveCount(0);
  await expect(second.locator("#christmas-settlement")).toContainText(/10,00/);
  const saved = JSON.parse(await download(second, /Sauvegarder Noël/));
  expect(saved.editions[0].recipients[0].purchases).toHaveLength(2);
  await page.evaluate(key => localStorage.removeItem(key), key);
  await expect(second.getByRole("button", { name: "Créer une édition" })).toBeVisible();
});

test("une écriture concurrente bloque le brouillon ouvert sans le perdre", async ({ page, context }) => {
  await open(page);
  const second = await context.newPage();
  await second.goto("/noel");
  const dialog = await startPurchase(page);
  await second.getByRole("button", { name: "Ajouter une personne" }).click();
  await second.getByLabel("Nom ou prénom").fill("Inès");
  await second.getByRole("button", { name: "Enregistrer" }).click();
  await expect(dialog.getByRole("alert").first()).toContainText(/changé|actualis/);
  await expect(dialog.getByLabel("Libellé de l’achat")).toHaveValue("Livre");
  await expect(dialog.getByRole("button", { name: "Enregistrer" })).toBeDisabled();
  await expect(page.locator("#christmas-settlement")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Abandonner/ }).click();
  await expect(page.getByText(/Gérer les personnes \(4\)/)).toBeVisible();
  const saved = JSON.parse(await download(page, /Sauvegarder Noël/));
  expect(saved.editions[0].recipients[0].purchases).toHaveLength(1);
});

test("un contenu brut peut être récupéré puis réinitialisé sans toucher au budget", async ({ page }) => {
  const raw = '  {"édition": "Noël",\n';
  await open(page, raw);
  await page.evaluate(key => localStorage.setItem(key, "[]"), budgetKey);
  expect(await download(page, /Télécharger les données brutes/)).toBe(raw);
  const reset = page.getByRole("button", { name: "Réinitialiser Noël", exact: true });
  await reset.click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Annuler" }).click();
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(raw);
  await reset.click();
  await dialog.getByRole("button", { name: "Confirmer la réinitialisation" }).click();
  await expect(page.getByRole("button", { name: "Créer une édition" })).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), budgetKey)).toBe("[]");
});

test("un changement externe invalide la confirmation de réinitialisation", async ({ page, context }) => {
  await open(page, "{");
  await page.getByRole("button", { name: "Réinitialiser Noël" }).click();
  const second = await context.newPage();
  await second.goto("/noel");
  const valid = serializeChristmasBackup([edition]);
  await second.evaluate(({ key, valid }) => localStorage.setItem(key, valid), { key, valid });
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Confirmer la réinitialisation" })).toBeDisabled();
  await dialog.getByRole("button", { name: "Annuler" }).click();
  await expect(page.getByRole("heading", { name: "Virements entre proches" })).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(valid);
});

test("un achat partagé garde ses montants après erreur, Échap et reprise", async ({ page }) => {
  await open(page);
  const dialog = await startPurchase(page);
  const amount = dialog.getByRole("textbox", { name: /payé par Léa/ });
  await amount.fill("9,999");
  await dialog.getByRole("checkbox", { name: "Zoé" }).check();
  const second = dialog.getByRole("textbox", { name: /payé par Zoé/ });
  await second.fill("20");
  await expect(dialog.getByText("Total incomplet")).toBeVisible();
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await expect(amount).toBeFocused();
  await expect(amount).toHaveAttribute("aria-invalid", "true");
  await expect(amount).toHaveAccessibleDescription(/deux décimales/);
  await amount.fill("9,99");
  await expect(amount).not.toHaveAttribute("aria-invalid", "true");
  await expect(dialog.locator("output")).toContainText("29,99");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Continuer/ }).click();
  await expect(second).toHaveValue("20");
  await expect(amount).toHaveValue("9,99");
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("article").getByText("Livre")).toBeVisible();
});

test("restaurer un fichier valide exige une confirmation avant de remplacer les données brutes", async ({ page }) => {
  await open(page, "{invalide");
  const valid = serializeChristmasBackup([edition]);
  await page.locator('input[type="file"]').setInputFiles({
    name: "noel.json", mimeType: "application/json", buffer: Buffer.from(valid),
  });
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("1 édition");
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe("{invalide");
  await dialog.getByRole("button", { name: "Remplacer et restaurer" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("heading", { name: "Virements entre proches" })).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(valid);
});

test("une écriture refusée garde la saisie et une nouvelle tentative réussit", async ({ page }) => {
  await open(page);
  const dialog = await startPurchase(page);
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function () {
      Storage.prototype.setItem = original;
      throw new DOMException("Quota", "QuotaExceededError");
    };
  });
  const save = dialog.getByRole("button", { name: "Enregistrer" });
  await save.click();
  await expect(dialog.getByRole("alert")).toContainText("pas pu enregistrer");
  await expect(dialog.getByLabel("Libellé de l’achat")).toHaveValue("Livre");
  await expect(dialog.getByRole("textbox", { name: /payé par Léa/ })).toHaveValue("30");
  await dialog.getByRole("button", { name: "Annuler" }).click();
  await page.getByRole("dialog", { name: /Abandonner la saisie/ }).getByRole("button", { name: "Continuer" }).click();
  await save.click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("article").getByText("Livre")).toBeVisible();
});

test("le bilan dirige vers une remise et le retour retrouve le bilan prêt", async ({ page }) => {
  const data = structuredClone(edition);
  data.recipients[0].delivery = null;
  await open(page, serializeChristmasBackup([data]));
  const settlement = page.locator("#christmas-settlement");
  const card = page.getByRole("article");
  await settlement.getByRole("button", { name: /Organiser la remise/ }).click();
  await expect(card.getByRole("button", { name: /Organiser la remise/ })).toBeFocused();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("radio", { name: "Enveloppe" }).check();
  await dialog.getByRole("radio", { name: "Noé" }).check();
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await card.getByRole("button", { name: "Retour au bilan" }).click();
  await expect(page.locator("#christmas-settlement-title")).toBeFocused();
  await expect(settlement).toContainText("Virements entre proches");
});

test("une répartition partielle met à jour le raccourci et cible ensuite un complément existant", async ({ page }) => {
  const data = structuredClone(edition);
  const gift = data.recipients[0];
  gift.pledges[0].cents = 5000;
  gift.delivery = null;
  await open(page, serializeChristmasBackup([data]));
  const settlement = page.locator("#christmas-settlement");
  const card = page.getByRole("article");
  await settlement.getByRole("button", { name: /Répartir 10,00/ }).click();
  for (const [amount, person] of [["10,00", "Noé"], ["5,00", "Zoé"]]) {
    const add = card.getByRole("button", { name: new RegExp("Répartir " + amount) });
    await expect(add).toBeVisible();
    await add.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("radio", { name: "Léa" })).toHaveCount(0);
    await dialog.getByRole("radio", { name: person }).check();
    await dialog.getByLabel(/Montant en euros/).fill(person === "Noé" ? "5" : "3");
    await dialog.getByRole("button", { name: "Enregistrer" }).click();
    await expect(dialog).toBeHidden();
  }
  await card.getByRole("button", { name: "Retour au bilan" }).click();
  await settlement.getByRole("button", { name: /Répartir 2,00/ }).click();
  await expect(card.getByRole("button", { name: /Modifier le complément de Noé/ })).toBeFocused();
});

test("pour un seul proche, le bilan cible l’ajout de personne ou le retrait de l’anomalie", async ({ page }) => {
  const solo = structuredClone(edition);
  solo.people = solo.people.slice(0, 1);
  const gift = solo.recipients[0];
  gift.delivery = null;
  gift.pledges = [];
  gift.purchases[0].payments[0].personId = "lea";
  await open(page, serializeChristmasBackup([solo]));
  const card = page.getByRole("article");
  const settlement = page.locator("#christmas-settlement");
  await settlement.getByRole("button", { name: /Répartir/ }).click();
  await expect(card.getByRole("button", { name: /Ajouter une personne/ })).toBeFocused();
  gift.overrunShares = [{ personId: "lea", cents: 8000 }];
  await open(page, serializeChristmasBackup([solo]));
  await settlement.getByRole("button", { name: /Ajuster les compléments/ }).click();
  await expect(card.getByRole("button", { name: /Retirer le complément historique/ })).toBeFocused();
});

async function holdChristmasLock(page: Page) {
  await page.evaluate(key => new Promise<void>(ready => {
    void navigator.locks.request(key, () => new Promise<void>(release => {
      window.addEventListener("release-test-lock", () => release(), { once: true });
      ready();
    }));
  }), key);
}

async function releaseUncontendedLock(page: Page) {
  const waiting = await page.evaluate(async key => {
    const { pending } = await navigator.locks.query();
    window.dispatchEvent(new Event("release-test-lock"));
    return pending?.some(lock => lock.name === key);
  }, key);
  expect(waiting).toBe(false);
}

test("un refus du verrou préserve le brouillon pour une nouvelle tentative", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Ajouter une personne" }).click();
  const name = page.getByLabel("Nom ou prénom");
  await name.fill("Mia");
  await page.evaluate(() => {
    Object.defineProperty(navigator.locks, "request", {
      configurable: true,
      value: () => Promise.reject(new Error("Denied")),
    });
  });
  await name.press("Enter");
  await expect(page.getByRole("dialog").getByRole("alert")).toBeFocused();
  await expect(name).toHaveValue("Mia");
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(serializeChristmasBackup([edition]));
  await page.evaluate(() => Reflect.deleteProperty(navigator.locks, "request"));
  await name.press("Enter");
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.reload();
  await page.getByText("Gérer les personnes (4)").click();
  await expect(page.getByRole("button", { name: "Retirer Mia" })).toBeVisible();
});

test("sans Web Locks, une version modifiée juste avant validation reste protégée", async ({ page }) => {
  await open(page);
  await page.evaluate(() => { Object.defineProperty(navigator, "locks", { value: undefined }); });
  await page.getByRole("button", { name: "Ajouter une personne" }).click();
  const name = page.getByLabel("Nom ou prénom");
  await name.fill("Mia");
  const newer = serializeChristmasBackup([{ ...edition, year: 2027 }]);
  await page.evaluate(({ key, newer }) => localStorage.setItem(key, newer), { key, newer });
  await name.press("Enter");
  await expect(page.getByRole("dialog")).toContainText("changé");
  await expect(name).toHaveValue("Mia");
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(newer);
});

test("une nouvelle participation à zéro reste à corriger sans perdre le participant", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /Ajouter une participation pour Léa/ }).click();
  const dialog = page.getByRole("dialog");
  const person = dialog.getByRole("radio", { name: "Zoé" });
  const amount = dialog.getByLabel(/Montant en euros/);
  await person.check();
  await amount.fill("0");
  await holdChristmasLock(page);
  await amount.press("Enter");
  await expect(amount).toHaveAttribute("aria-invalid", "true");
  await expect(amount).toBeFocused();
  await expect(amount).toHaveAccessibleDescription(/supérieur à 0/);
  await expect(person).toBeChecked();
  await releaseUncontendedLock(page);
  await amount.fill("5");
  await amount.press("Enter");
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(page.getByRole("button", { name: /Modifier la participation de Zoé pour Léa, 5,00/ })).toBeVisible();
});

test("une participation ramenée à zéro exige une confirmation de retrait", async ({ page }) => {
  await open(page);
  const edit = page.getByRole("button", { name: /Modifier la participation de Noé/ });
  const saved = await page.evaluate(key => localStorage.getItem(key), key);
  await edit.press("Enter");
  const dialog = page.getByRole("dialog");
  const amount = dialog.getByLabel(/Montant en euros/);
  await amount.fill("0");
  await holdChristmasLock(page);
  await amount.press("Enter");
  const keep = dialog.getByRole("button", { name: "Garder la ligne" });
  await expect(keep).toBeFocused();
  await releaseUncontendedLock(page);
  await page.keyboard.press("Enter");
  await expect(keep).toBeHidden();
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(saved);
  await amount.fill("0");
  await amount.press("Enter");
  await expect(keep).toBeFocused();
  await dialog.getByRole("button", { name: "Retirer la participation" }).press("Enter");
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("heading", { name: "Léa", exact: true })).toBeFocused();
  await page.reload();
  await expect(page.getByRole("article", { name: "Léa" })).toBeVisible();
  await expect(edit).toHaveCount(0);
});

test("un retrait sans focus sur le bouton d’ouverture revient au titre de la fiche", async ({ page }) => {
  await open(page);
  // Certains navigateurs n’accordent pas le focus aux boutons au clic.
  await page.getByRole("button", { name: /Modifier la participation de Noé/ }).dispatchEvent("click");
  const dialog = page.getByRole("dialog");
  const remove = dialog.getByRole("button", { name: "Retirer la participation" });
  await remove.click();
  await expect(dialog.getByRole("button", { name: "Garder la ligne" })).toBeVisible();
  await remove.click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("heading", { name: "Léa", exact: true })).toBeFocused();
});

test("la navigation entre les fiches cible les titres à l’ajout, au retour et au retrait", async ({ page }) => {
  await open(page);
  const navigation = page.getByRole("navigation", { name: "Accès aux fiches" });
  const recipients = page.getByRole("heading", { name: "Destinataires", exact: true });
  await expect(navigation).toHaveCount(0);
  await page.getByRole("button", { name: "Ajouter un destinataire" }).press("Enter");
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("radio", { name: "Zoé" }).check();
  await dialog.getByRole("button", { name: "Ajouter le destinataire" }).press("Enter");
  const zoe = page.getByRole("heading", { name: "Zoé", exact: true });
  await expect(zoe).toBeFocused();
  await expect(zoe).toBeInViewport();
  await page.getByRole("article", { name: "Zoé" }).getByRole("link", { name: "Retour aux destinataires" }).press("Enter");
  await expect(recipients).toBeFocused();
  await navigation.getByRole("link", { name: /Léa/ }).press("Enter");
  const lea = page.getByRole("heading", { name: "Léa", exact: true });
  await expect(lea).toBeFocused();
  await expect(lea).toBeInViewport();
  await page.getByRole("button", { name: "Retirer le destinataire Léa" }).press("Enter");
  await dialog.getByRole("button", { name: "Retirer la fiche" }).press("Enter");
  await expect(recipients).toBeFocused();
  await expect(lea).toHaveCount(0);
  await expect(navigation).toHaveCount(0);
});

test("Entrée enregistre une participation et le retrait reste explicite", async ({ page }) => {
  await open(page);
  const edit = page.getByRole("button", { name: /Modifier la participation de Noé/ });
  await edit.click();
  const dialog = page.getByRole("dialog");
  const remove = dialog.getByRole("button", { name: "Retirer la participation" });
  await remove.click();
  await dialog.getByLabel(/Montant en euros/).press("Enter");
  await expect(dialog).toBeHidden();
  await edit.click();
  await remove.click();
  await remove.click();
  await expect(dialog).toBeHidden();
  await expect(edit).toHaveCount(0);
});

test("deux validations concurrentes ne peuvent pas écraser la première écriture", async ({ page, context }) => {
  await open(page);
  const second = await context.newPage();
  await second.goto("/noel");
  for (const [index, tab] of [page, second].entries()) {
    await tab.getByRole("button", { name: "Ajouter une personne" }).click();
    await tab.getByLabel("Nom ou prénom").fill(["Mia", "Lou"][index]);
  }
  await holdChristmasLock(page);
  await Promise.all([page, second].map(tab => tab.getByRole("button", { name: "Enregistrer" }).click()));
  await page.evaluate(() => window.dispatchEvent(new Event("release-test-lock")));
  await expect.poll(async () => (await page.getByRole("dialog").count()) + (await second.getByRole("dialog").count())).toBe(1);
  const loser = await page.getByRole("dialog").count() ? page : second;
  await expect(loser.getByRole("dialog")).toContainText("changé");
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), key);
  expect(saved.editions[0].people).toHaveLength(4);
  expect(saved.editions[0].people[3].name).not.toBe(await loser.getByLabel("Nom ou prénom").inputValue());
});

test("Échap ferme un formulaire intact et le navigateur protège une saisie modifiée", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /Ajouter un achat.*Léa/ }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  const dialog = await startPurchase(page);
  const warning = page.waitForEvent("dialog");
  await page.evaluate(() => { setTimeout(() => location.reload(), 0); });
  const prompt = await warning;
  expect(prompt.type()).toBe("beforeunload");
  await prompt.dismiss();
  await expect(dialog.getByLabel("Libellé de l’achat")).toHaveValue("Livre");
});

test("une fiche supprimée dans un autre onglet ne ferme pas la saisie en cours", async ({ page, context }) => {
  await open(page);
  const second = await context.newPage();
  await second.goto("/noel");
  const dialog = await startPurchase(page);
  await second.evaluate(key => localStorage.removeItem(key), key);
  await expect(dialog.getByRole("button", { name: "Enregistrer" })).toBeDisabled();
  await expect(dialog.getByLabel("Libellé de l’achat")).toHaveValue("Livre");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Abandonner", exact: true }).click();
  await expect(page.getByRole("button", { name: "Créer une édition" })).toBeVisible();
});

test("une lecture de fichier différée ne recouvre pas un brouillon de Noël", async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    const read = File.prototype.text;
    File.prototype.text = async function () {
      await new Promise<void>(resolve => window.addEventListener("finish-file", () => resolve(), { once: true }));
      return read.call(this);
    };
  });
  await page.locator('input[type="file"]').setInputFiles({
    name: "noel.json", mimeType: "application/json", buffer: Buffer.from(serializeChristmasBackup([edition])),
  });
  const dialog = await startPurchase(page);
  await page.evaluate(() => window.dispatchEvent(new Event("finish-file")));
  await expect(page.getByText(/Une saisie est en cours/)).toBeAttached();
  await expect(page.locator("dialog[open]")).toHaveCount(1);
  await expect(dialog.getByLabel("Libellé de l’achat")).toHaveValue("Livre");
});
