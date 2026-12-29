import { expect, test } from "@playwright/test";
import { expectRendered, source } from "./helpers";

const unavailable = "Couldn’t load community diagrams right now.";

test("an empty gallery still offers templates that open with their name", async ({ page }) => {
  await page.route("**/api/gallery", (route) => route.fulfill({ json: [] }));
  await page.goto("/gallery");
  await expect(page.getByRole("heading", { name: "From the community" })).toHaveCount(0);
  await page.getByRole("link", { name: "Sequence (Mermaid)" }).click();
  await expect(page.getByLabel("Diagram title")).toHaveValue("Sequence (Mermaid)");
  await expect.poll(() => source(page)).toContain("sequenceDiagram");
  await expectRendered(page);
});

test("a gallery HTTP error is said, and templates stay", async ({ page }) => {
  // Even an array-shaped error payload is not a successful response.
  await page.route("**/api/gallery", (route) => route.fulfill({ status: 503, json: [] }));
  await page.goto("/gallery");
  await expect(page.getByRole("status").filter({ hasText: unavailable })).toBeVisible();
  await expect(page.getByRole("link", { name: "Flowchart" })).toBeVisible();
});

test("an invalid gallery response falls back without rendering broken links", async ({ page }) => {
  await page.route("**/api/gallery", (route) => route.fulfill({ json: [{ id: "bad", title: "Broken" }] }));
  await page.goto("/gallery");
  await expect(page.getByRole("status").filter({ hasText: unavailable })).toBeVisible();
  await expect(page.getByRole("link", { name: "Broken" })).toHaveCount(0);
});

test("community diagrams come first", async ({ page }) => {
  await page.route("**/api/gallery", (route) => route.fulfill({
    json: [{ id: "public-fixture", title: "Community Mermaid", source: "flowchart LR\n A --> B" }],
  }));
  await page.goto("/gallery");
  await expect(page.getByRole("link", { name: "Community Mermaid" })).toHaveAttribute("href", /^\/app#/);
});
