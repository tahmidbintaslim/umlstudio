// Signed-out flows: pages, every template, whiteboard, access control and headers.
import { expect, test } from "@playwright/test";
import { EXAMPLES } from "../src/lib/examples";
import { collectErrors, expectNewRender, expectRendered, freshEditor, pickTemplate, source } from "./helpers";

test("public pages respond", async ({ request }) => {
  for (const path of ["/", "/app", "/board", "/diagrams", "/diagrams/er-diagram", "/gallery", "/developers", "/sign-in", "/sign-up", "/robots.txt", "/sitemap.xml"])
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
  // Guests get a few AI tries, so check the refusal of a bad request instead of spending one.
  expect([400, 401]).toContain((await request.post("/api/ai", { data: { mode: "nope" } })).status());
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

test("signed-out landing page keeps GitHub links and opens AI without an account", async ({ page }) => {
  await page.goto("/");
  const repo = "https://github.com/tahmidbintaslim/umlstudio";
  await expect(page.getByRole("link", { name: "Star on GitHub" })).toHaveAttribute("href", repo);
  await expect(page.getByRole("link", { name: "Feedback" })).toHaveAttribute("href", `${repo}/issues/new/choose`);
  await page.getByRole("link", { name: "Draw with AI" }).click();
  await expect(page.getByRole("dialog", { name: "AI diagram assistant" }).getByText(/3 free tries a day/)).toBeVisible();
});

test("home page demo and sentence carry over to the editor", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); // no auto-typed line
  await page.goto("/");
  await page.locator("#live-sketch").fill("Cat -> Dog: hello");
  await expect(page.getByRole("img", { name: "Sequence diagram: Cat to Dog, hello" })).toBeVisible();
  await page.getByRole("link", { name: "Open this in the editor" }).click();
  await expect(page.locator(".cm-content")).toContainText("Cat -> Dog: hello");

  await page.goto("/");
  await page.getByLabel("Describe your diagram").fill("Library loans");
  await page.getByRole("button", { name: "Draw it" }).click();
  const ai = page.getByRole("dialog", { name: "AI diagram assistant" });
  await expect(ai.getByRole("textbox").first()).toHaveValue("Library loans");
});

test("phone comparison switches brand without widening the page", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/");
  await page.getByRole("button", { name: "Miro", exact: true }).click();
  await expect(page.getByText("3 editable boards").filter({ visible: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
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

test("share link restores the diagram, its name, and keeps edits after a reload", async ({ page, context, browser }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await freshEditor(page);
  await pickTemplate(page, "Class");
  await page.getByLabel("Share").click();
  await page.getByRole("button", { name: "Copy share link" }).click();
  const url = await page.evaluate(() => navigator.clipboard.readText());
  expect(url).toContain("/app#");
  const other = await (await browser.newContext()).newPage(); // someone else, with an empty browser
  await other.goto(url);
  await expect(other.locator(".cm-content")).toContainText("class");
  await expect(other.getByLabel("Diagram title")).toHaveValue("Class");
  await other.locator(".cm-line").nth(1).click();
  await other.keyboard.press("Home");
  await other.keyboard.type("' my edit\n");
  await expect.poll(() => source(other)).toContain("my edit");
  await other.reload();
  await expect(other.locator(".cm-content")).toContainText("my edit");
});

test("opening a template keeps the diagram you were writing", async ({ page }) => {
  await freshEditor(page);
  await page.locator(".cm-content").click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type("flowchart LR\n Mine --> Yours");
  await expect.poll(() => source(page)).toContain("Mine");
  await pickTemplate(page, "Class");
  await expect.poll(() => source(page)).toContain("@startuml");
  await page.getByLabel("My diagrams").click();
  await page.getByRole("dialog", { name: "My diagrams" }).locator("li button").first().click();
  await expect.poll(() => source(page)).toContain("Mine");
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
  const dot = await call(4, "tools/call", { name: "render_diagram", arguments: { source: "@startdot\ndigraph { a -> b }\n@enddot", format: "svg" } });
  expect(dot.result.content[0].text).toContain("Rendered graphviz diagram");
  const bad = await call(3, "tools/call", { name: "render_diagram", arguments: { source: "sequenceDiagram\n A->>" } });
  expect(bad.result.isError).toBe(true);
});
