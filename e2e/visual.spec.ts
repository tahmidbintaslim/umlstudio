// Visual regression: compares key screens with committed baselines in e2e/__screenshots__.
// Baselines come from CI's Playwright container (the reference renderer). After an intended UI change,
// update them with: npx playwright test visual --update-snapshots, or copy "*-actual.png" from the
// failed CI run's playwright-results artifact.
import { expect, test } from "@playwright/test";
import { expectRendered, freshEditor, pickTemplate } from "./helpers";

// Live data (GitHub star count) changes between runs, so it is masked.
const masks = (page: import("@playwright/test").Page) => [page.locator('a[href*="github.com"]')];

test("landing page", async ({ page }) => {
  // The hero demo types a fourth line after load; reduced motion keeps it still.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot("landing.png", { mask: masks(page) });
});

test("diagram types index", async ({ page }) => {
  await page.goto("/diagrams");
  await expect(page).toHaveScreenshot("diagrams.png", { mask: masks(page) });
});

for (const scheme of ["light", "dark"] as const) {
  test(`editor (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await freshEditor(page);
    await page.evaluate((s) => localStorage.setItem("theme", s), scheme);
    await page.reload();
    await pickTemplate(page, "Class");
    await expectRendered(page);
    await page.mouse.move(0, 0);
    await expect(page).toHaveScreenshot(`editor-${scheme}.png`, { mask: masks(page) });
  });
}

test("Mermaid hand-drawn preview", async ({ page }) => {
  await freshEditor(page);
  await pickTemplate(page, "Flowchart");
  await page.getByLabel("Diagram style").click();
  await page.getByRole("button", { name: "Hand-drawn", exact: true }).click();
  await expectRendered(page);
  await page.mouse.move(0, 0);
  // Stable because renderMermaid fixes handDrawnSeed.
  await expect(page.locator('img[alt$=" diagram"]')).toHaveScreenshot("mermaid-hand-drawn.png");
});
