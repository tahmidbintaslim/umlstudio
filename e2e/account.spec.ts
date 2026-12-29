// Signed-in flows with the dev test user. Clerk development instances accept the fixed code
// 424242 for "+clerk_test" emails, so this needs no secrets. Uses one AI request per run.
import { expect, test, type Page } from "@playwright/test";
import { expectRendered, freshEditor, pickTemplate } from "./helpers";

const EMAIL = process.env.E2E_EMAIL || "umlstudio-e2e+clerk_test@example.com";
test.describe.configure({ mode: "serial" });

async function signIn(page: Page) {
  await page.goto("/sign-in");
  await page.getByLabel(/Email address/i).fill(EMAIL);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  const code = page.getByRole("textbox", { name: "Enter verification code" });
  await code.pressSequentially("424242", { delay: 50 });
  // Clerk usually submits a complete code itself; press Continue if it is still waiting.
  await page.waitForURL("**/app**", { timeout: 8_000 }).catch(async () => {
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.waitForURL("**/app**", { timeout: 30_000 });
  });
}

test("save, publish, review with AI, delete", async ({ page }) => {
  test.setTimeout(180_000);
  await signIn(page);
  // Remove diagrams left by an earlier failed run (only this test user's "E2E" titles).
  await page.evaluate(async () => {
    const rows: { id: string; title: string }[] = await (await fetch("/api/diagrams")).json();
    await Promise.all(rows.filter((r) => r.title.startsWith("E2E ")).map((r) => fetch(`/api/diagrams/${r.id}`, { method: "DELETE" })));
  });
  await freshEditor(page);
  await pickTemplate(page, "Class");
  await expectRendered(page);

  const title = `E2E ${Date.now()}`;
  await page.getByLabel(/Diagram title/i).fill(title);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  // Free-tier Neon sleeps when idle; the first query can take several seconds.
  await expect(page.getByText("Saved", { exact: true })).toBeVisible({ timeout: 20_000 });

  // Library: publish to the gallery queue, then withdraw.
  await page.getByLabel("My diagrams").click();
  const row = page.getByRole("region", { name: "In your account" }).locator("li", { hasText: title });
  await row.hover();
  await row.getByRole("button", { name: "Publish" }).click();
  await expect(row.getByRole("button", { name: "In review" })).toBeVisible();
  await row.getByRole("button", { name: "In review" }).click();
  await expect(row.getByRole("button", { name: "Publish" })).toBeAttached();
  await page.keyboard.press("Escape");

  // AI review returns feedback and offers to apply it.
  await page.getByRole("button", { name: "AI", exact: true }).click();
  await page.getByRole("tab", { name: "Review" }).click();
  await page.getByRole("button", { name: "Review my diagram" }).click();
  await expect(page.getByRole("button", { name: /Fix these issues with AI/ })).toBeVisible({ timeout: 90_000 });
  await expect(page.getByText("Feedback", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");

  // Clean up: delete the saved diagram.
  await page.getByLabel("My diagrams").click();
  page.once("dialog", (d) => d.accept());
  await row.hover();
  await row.getByRole("button", { name: `Delete ${title}` }).click();
  await expect(row).toHaveCount(0);
});
