import { expect, test } from "@playwright/test";

test.use({ colorScheme: "dark" });

for (const { path, role, action } of [
  { path: "/", role: "button", action: "Ajouter ma première entrée" },
  { path: "/noel", role: "button", action: "Créer une édition" },
  { path: "/introuvable", role: "link", action: "Mon budget" },
  { path: "/500", role: "button", action: "Recharger la page" },
] as const) {
  test(`${path} conserve Prune et pêche quelle que soit la préférence système`, async ({ page }) => {
    await page.goto(path);

    const theme = page.locator('meta[name="theme-color"]');
    await expect(theme).toHaveCount(1);
    await expect(theme).toHaveAttribute("content", "#fbf6ef");
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute("content", "only light");

    const primary = page.getByRole(role, { name: action, exact: true });
    for (const colorScheme of ["dark", "light"] as const) {
      await page.emulateMedia({ colorScheme });
      await expect(page.locator("body")).toHaveCSS("background-color", "rgb(251, 246, 239)");
      await expect(primary).toHaveCSS("background-color", "rgb(112, 35, 78)");
    }
  });
}
