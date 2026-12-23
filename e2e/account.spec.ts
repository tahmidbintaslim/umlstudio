// Signed-in flows. Production runs on a Clerk production instance, which has no fixed test code,
// so the test signs in with a server-made token. Needs CLERK_SECRET_KEY, CLERK_PUBLISHABLE_KEY and
// a user with E2E_EMAIL (no MFA) in that Clerk instance. Uses one AI request per run.
import { clerk, clerkSetup } from "@clerk/testing/playwright";
import { expect, test, type Page } from "@playwright/test";
import { expectRendered, freshEditor, pickTemplate } from "./helpers";

const EMAIL = process.env.E2E_EMAIL || "umlstudio-e2e+clerk_test@example.com";
test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  // Fail with the reason instead of a sign-in timeout: a missing key must not look like a pass.
  if (!process.env.CLERK_SECRET_KEY) throw new Error("CLERK_SECRET_KEY is not set: the signed-in test cannot run");
  await clerkSetup();
});

async function signIn(page: Page) {
  await page.goto("/");
  await clerk.signIn({ page, emailAddress: EMAIL });
  await page.goto("/app");
  await page.waitForURL("**/app**", { timeout: 30_000 });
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
  const row = page.getByRole("dialog", { name: "My diagrams" }).locator("li", { hasText: title });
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
