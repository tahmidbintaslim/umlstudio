import { expect, type Page } from "@playwright/test";

// Open the editor on a clean slate (no draft from a previous test).
export async function freshEditor(page: Page, path = "/app") {
  await page.goto(path);
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem("umlstudio:analytics", "no"); // keep the analytics question answered
  });
  await page.reload();
  await expect(page.locator(".cm-content")).toBeVisible();
}

export async function pickTemplate(page: Page, name: string) {
  await page.getByText("Templates", { exact: true }).click();
  await page.getByRole("button", { name, exact: true }).click();
}

// The preview image appears and no syntax error is shown.
export async function expectRendered(page: Page) {
  await expect(page.locator('img[alt$=" diagram"]')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/^\s*Syntax error/)).toBeHidden({ timeout: 15_000 });
}

// Run an action and wait until the preview shows a new render (not the previous image).
export async function expectNewRender(page: Page, action: () => Promise<void>) {
  const img = page.locator('img[alt$=" diagram"]');
  const before = await img.getAttribute("src").catch(() => null);
  await action();
  if (before) await expect(img).not.toHaveAttribute("src", before, { timeout: 20_000 });
  await expectRendered(page);
}

export const source = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("umlstudio:draft") || "{}").source as string);

// Errors the app throws in the browser; tests assert this stays empty.
export function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}
