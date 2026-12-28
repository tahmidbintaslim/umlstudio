import { expect, test } from "@playwright/test";
import { expectRendered } from "./helpers";

const sample = "Open the sequence diagram example";
const unavailable = "Couldn’t load community diagrams right now.";

test("signed-out users can open the local example from an empty gallery", async ({ page }) => {
  await page.route("**/api/gallery", (route) => route.fulfill({ json: [] }));
  await page.goto("/gallery");
  await expect(page.getByRole("status").filter({ hasText: "No community diagrams have been published yet." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Built-in example" })).toBeVisible();
  await page.getByRole("link", { name: sample }).click();
  await expect(page).toHaveURL(/\/app#/);
  await expect(page.locator(".cm-content")).toContainText("Reader->>App: Open dashboard");
  await expectRendered(page);
});

test("a gallery HTTP error is not described as an empty gallery", async ({ page }) => {
  // Even an array-shaped error payload is not a successful response.
  await page.route("**/api/gallery", (route) => route.fulfill({ status: 503, json: [] }));
  await page.goto("/gallery");
  await expect(page.getByRole("status").filter({ hasText: unavailable })).toBeVisible();
  await expect(page.getByText("No community diagrams have been published yet.")).toHaveCount(0);
  await expect(page.getByRole("link", { name: sample })).toBeVisible();
});

test("an invalid gallery response falls back without rendering broken links", async ({ page }) => {
  await page.route("**/api/gallery", (route) => route.fulfill({ json: [{ id: "bad", title: "Broken" }] }));
  await page.goto("/gallery");
  await expect(page.getByRole("status").filter({ hasText: unavailable })).toBeVisible();
  await expect(page.getByRole("link", { name: "Broken" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: sample })).toBeVisible();
});

test("populated gallery still displays community diagrams", async ({ page }) => {
  await page.route("**/api/gallery", (route) => route.fulfill({
    json: [{ id: "public-fixture", title: "Community Mermaid", source: "flowchart LR\n A --> B" }],
  }));
  await page.goto("/gallery");
  await expect(page.getByRole("link", { name: /Community Mermaid/ })).toHaveAttribute("href", /^\/app#/);
  await expect(page.getByRole("link", { name: sample })).toHaveCount(0);
});
