// Signed-out flows: pages, every template, whiteboard, access control and headers.
import { expect, test } from "@playwright/test";
import { EXAMPLES } from "../src/lib/examples";
import { collectErrors, expectNewRender, expectRendered, freshEditor, pickTemplate } from "./helpers";

test("public pages respond", async ({ request }) => {
  for (const path of ["/", "/app", "/board", "/diagrams", "/diagrams/er-diagram", "/gallery", "/sign-in", "/sign-up", "/robots.txt", "/sitemap.xml"])
    expect((await request.get(path)).status(), path).toBe(200);
});

test("security headers are set", async ({ request }) => {
  const h = (await request.get("/")).headers();
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
});

test("unknown pages show the 404 page", async ({ page }) => {
  const res = await page.goto("/no-such-page");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This page doesn't exist" })).toBeVisible();
  await page.getByRole("link", { name: "Browse diagram types" }).click();
  await page.waitForURL("**/diagrams");
});

test("phone menu opens, navigates and closes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Open menu" });
  await toggle.click();
  const menu = page.getByRole("navigation", { name: "Main" });
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await toggle.click();
  await menu.getByRole("link", { name: "Gallery" }).click();
  await page.waitForURL("**/gallery");
  await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();
});

test("admin and private APIs are closed to signed-out users", async ({ request }) => {
  expect((await request.get("/api/admin")).status()).toBe(404);
  expect((await request.post("/api/admin", { data: { id: "x", action: "approve" } })).status()).toBe(404);
  expect((await request.get("/api/diagrams")).status()).toBe(401);
  expect((await request.patch("/api/diagrams/00000000-0000-0000-0000-000000000000", { data: { publish: true } })).status()).toBe(401);
  expect((await request.post("/api/ai", { data: { mode: "create", prompt: "x" } })).status()).toBe(401);
});

test("every template renders", async ({ page }) => {
  test.setTimeout(240_000);
  const errors = collectErrors(page);
  await freshEditor(page);
  for (const [i, ex] of EXAMPLES.entries()) {
    await test.step(ex.name, async () => {
      // The editor opens on the first template, so picking it doesn't re-render.
      if (i === 0) await pickTemplate(page, ex.name).then(() => expectRendered(page));
      else await expectNewRender(page, () => pickTemplate(page, ex.name));
    });
  }
  expect(errors).toEqual([]);
});

test("signed-out landing page keeps GitHub links and explains that AI requires an account", async ({ page }) => {
  await page.goto("/");
  const repo = "https://github.com/tahmidbintaslim/umlstudio";
  await expect(page.getByRole("link", { name: "Star on GitHub" })).toHaveAttribute("href", repo);
  await expect(page.getByRole("link", { name: "Feedback" })).toHaveAttribute("href", `${repo}/issues/new/choose`);
  await page.getByRole("link", { name: "Try AI (sign-in required)" }).click();
  await expect(page).toHaveURL(/\/app\?ai=1$/);
  await expect(page.getByRole("button", { name: "Sign in to use AI" })).toBeVisible();
});

test("Mermaid diagram converts to whiteboard shapes", async ({ page }) => {
  const errors = collectErrors(page);
  await freshEditor(page);
  await page.evaluate(() => localStorage.removeItem("umlstudio:board"));
  await pickTemplate(page, "Flowchart");
  await expectRendered(page);
  await page.getByRole("button", { name: /Edit on whiteboard/ }).click();
  await page.waitForURL("**/board**");
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("umlstudio:board") || "{}").elements?.length ?? 0), { timeout: 20_000 }).toBeGreaterThan(5);
  expect(errors).toEqual([]);
});

test("share link restores the diagram", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await freshEditor(page);
  await pickTemplate(page, "Class");
  await page.getByLabel("Share").click();
  await page.getByRole("button", { name: "Copy share link" }).click();
  const url = await page.evaluate(() => navigator.clipboard.readText());
  expect(url).toContain("/app#");
  const other = await context.newPage();
  await other.goto(url);
  await expect(other.locator(".cm-content")).toContainText("class");
});

test("MCP server renders a diagram for AI tools", async ({ request }) => {
  const call = (id: number, method: string, params = {}) =>
    request.post("/mcp", {
      headers: { Accept: "application/json, text/event-stream", "MCP-Protocol-Version": "2025-06-18" },
      data: { jsonrpc: "2.0", id, method, params },
    }).then(async (r) => JSON.parse((await r.text()).match(/^data: (.*)$/m)![1]));
  expect((await call(1, "tools/list")).result.tools.map((t: { name: string }) => t.name)).toEqual(["render_diagram", "get_diagram_examples"]);
  const ok = await call(2, "tools/call", { name: "render_diagram", arguments: { source: "@startuml\nA -> B : hi\n@enduml" } });
  expect(ok.result.content[0].text).toContain("https://umlstudio.tahmid.space/app#");
  expect(ok.result.content[1]).toMatchObject({ type: "image", mimeType: "image/png" });
  const bad = await call(3, "tools/call", { name: "render_diagram", arguments: { source: "sequenceDiagram\n A->>" } });
  expect(bad.result.isError).toBe(true);
});
