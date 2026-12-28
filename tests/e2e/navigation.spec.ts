import { expect, test } from "@playwright/test";

for (const area of ["Budget", "Noël"]) {
  for (const direction of ["back", "forward"] as const) {
    test(`${area} protège la saisie lors de ${direction === "back" ? "Retour" : "Suivant"}`, async ({ page }) => {
      const budget = area === "Budget";
      const startOnBudget = direction === "forward" ? budget : !budget;
      const addBudget = "Ajouter ma première entrée";
      const addChristmas = "Créer une édition";
      await page.goto(startOnBudget ? "/" : "/noel");
      await page.getByRole("button", { name: startOnBudget ? addBudget : addChristmas }).waitFor();
      await page.getByRole("link", {
        name: startOnBudget ? "Cadeaux de Noël" : "Mon budget", exact: true,
      }).click();
      await page.getByRole("button", { name: startOnBudget ? addChristmas : addBudget }).waitFor();
      if (direction === "forward") await page.goBack();

      await page.getByRole("button", { name: budget ? addBudget : addChristmas }).click();
      const form = page.getByRole("dialog");
      const field = form.getByLabel(budget ? "Montant (€)" : "Année");
      const draft = budget ? "765,43" : "2037";
      await field.fill(draft);

      const warning = page.waitForEvent("dialog", { timeout: 3000 });
      await page.evaluate(action => history[action](), direction);
      const prompt = await warning;
      expect(prompt.type()).toBe("beforeunload");
      await prompt.dismiss();
      await expect(field).toHaveValue(draft);
      await expect(page).toHaveURL(budget ? "/" : "/noel");

      if (direction === "back") {
        const reloadWarning = page.waitForEvent("dialog", { timeout: 3000 });
        await page.evaluate(() => { setTimeout(() => location.reload(), 0); });
        const reloadPrompt = await reloadWarning;
        expect(reloadPrompt.type()).toBe("beforeunload");
        await reloadPrompt.dismiss();
        await expect(field).toHaveValue(draft);
      }

      await page.keyboard.press("Escape");
      await form.getByRole("button", { name: "Abandonner", exact: true }).click();
      await expect(form).toBeHidden();
      await page.evaluate(action => history[action](), direction);
      await expect(page).toHaveURL(budget ? "/noel" : "/");
    });
  }
}
