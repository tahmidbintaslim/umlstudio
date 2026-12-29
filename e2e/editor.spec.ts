// Editor features: styling, layout, errors, snippets, click-to-code and exports.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { collectErrors, expectRendered, freshEditor, pickTemplate, source } from "./helpers";

let errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors = collectErrors(page);
  await freshEditor(page);
});
test.afterEach(() => expect(errors, "uncaught page errors").toEqual([]));

test("PlantUML themes and layout direction", async ({ page }) => {
  await pickTemplate(page, "Class");
  for (const theme of ["Mono", "Sketchy (outline)", "Blueprint"]) {
    await page.getByLabel("Diagram style").click();
    await page.getByRole("button", { name: theme, exact: true }).click();
    await expect.poll(() => source(page)).toContain(`!theme ${theme.toLowerCase().replace(" (outline)", "-outline")}`);
    await expectRendered(page);
  }
  await page.getByLabel("Swap layout direction").click();
  await expect.poll(() => source(page)).toContain("left to right direction");
  await expectRendered(page);
});

test("direction switch is hidden where it doesn't apply", async ({ page }) => {
  await pickTemplate(page, "Sequence");
  await expect(page.getByLabel("Swap layout direction")).toBeHidden();
});

test("Mermaid hand-drawn look, dark theme and ELK layout", async ({ page }) => {
  await pickTemplate(page, "Flowchart");
  await page.getByLabel("Diagram style").click();
  await page.getByRole("button", { name: "Hand-drawn", exact: true }).click();
  await expectRendered(page);
  await page.getByLabel("Diagram style").click();
  await page.getByRole("button", { name: "Dark", exact: true }).click();
  await page.getByLabel("Diagram style").click();
  await page.getByRole("button", { name: /Smart layout/ }).click();
  await expect.poll(() => source(page)).toContain('"layout":"elk"');
  expect(await source(page)).toContain('"look":"handDrawn"');
  await expectRendered(page);
  await page.getByLabel("Swap layout direction").click();
  await expect.poll(() => source(page)).toMatch(/flowchart TD/);
  await expectRendered(page);
});

test("syntax errors highlight the failing line", async ({ page }) => {
  await page.locator(".cm-content").click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type("flowchart TD\n A --> B\n B --> {{\n");
  await expect(page.getByText(/Syntax error · line 3/)).toBeVisible({ timeout: 15_000 });
  await expect(page.locator(".cm-error-line")).toHaveCount(1);
  await expect(page.getByRole("alert").filter({ hasText: "syntax error on line 3" })).toBeVisible();

  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type("@startuml\nA -> B\nthis is bad ::\n@enduml");
  await expect(page.getByText(/Syntax error · line 3/)).toBeVisible({ timeout: 15_000 });
});

test("snippets insert below the cursor", async ({ page }) => {
  await pickTemplate(page, "Class");
  await page.locator(".cm-line").first().click();
  await page.getByLabel("Syntax snippets").click();
  await page.getByRole("button", { name: /Composition \/ aggregation/ }).click();
  await expect.poll(() => source(page)).toContain('Car *-- "4" Wheel');
  await expectRendered(page);
});

test("click a label to find it in code, double-click to rename", async ({ page }) => {
  await pickTemplate(page, "Flowchart");
  await expectRendered(page);
  const img = page.locator('img[alt$=" diagram"]');
  // Find "Authenticated?" by text position in the off-screen layout of the same SVG.
  const pt = await img.evaluate(async (el: HTMLImageElement) => {
    const svg = await (await fetch(el.src)).text();
    const host = document.createElement("div");
    host.innerHTML = svg.replace(/<script[\s\S]*?<\/script>/g, "");
    document.body.appendChild(host);
    const s = host.querySelector("svg")!.getBoundingClientRect();
    const t = [...host.querySelectorAll("text")].find((x) => x.textContent?.includes("Authenticated"))!.getBoundingClientRect();
    host.remove();
    return { fx: (t.left + t.width / 2 - s.left) / s.width, fy: (t.top + t.height / 2 - s.top) / s.height };
  });
  const box = (await img.boundingBox())!;
  await page.mouse.click(box.x + pt.fx * box.width, box.y + pt.fy * box.height);
  await expect.poll(() => page.evaluate(() => getSelection()?.toString())).toBe("Authenticated?");

  await page.mouse.dblclick(box.x + pt.fx * box.width, box.y + pt.fy * box.height);
  await page.getByLabel(/^New name for/).fill("Signed in?");
  await page.keyboard.press("Enter");
  await expect.poll(() => source(page)).toContain("Signed in?");
  expect(await source(page)).not.toContain("Authenticated?");
});

test("exports: SVG, PNG 2x/4x, transparent PNG, clipboard", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await pickTemplate(page, "Class");
  await expectRendered(page);
  const size = (f: string) => { const b = readFileSync(f); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), alpha: b[25] === 6 }; };
  const save = async (item: string) => {
    await page.getByLabel("Download").click();
    const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: item }).click()]);
    return (await d.path())!;
  };
  expect(readFileSync(await save("SVG image"), "utf8")).toContain("<svg");
  const p2 = size(await save("PNG image")), p4 = size(await save("PNG, high resolution (4×)"));
  expect(p4.w).toBe(p2.w * 2);
  const pt = readFileSync(await save("PNG, transparent background"));
  expect(pt[25]).toBe(6); // RGBA
  // A transparent export has transparent corner pixels; check via the browser's decoder.
  const corner = await page.evaluate(async (b64) => {
    const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
    const c = new OffscreenCanvas(img.width, img.height).getContext("2d")!;
    c.drawImage(img, 0, 0);
    return c.getImageData(0, 0, 1, 1).data[3];
  }, pt.toString("base64"));
  expect(corner).toBe(0);

  await page.getByLabel("Download").click();
  await page.getByRole("button", { name: "Copy image to clipboard" }).click();
  await expect(page.getByText("Image copied")).toBeVisible();
});

test("code-to-diagram entry point opens the AI panel", async ({ page }) => {
  await page.getByText("Templates", { exact: true }).click();
  await page.getByRole("button", { name: /From my code or SQL/ }).click();
  await expect(page.getByRole("dialog", { name: "AI diagram assistant" })).toBeVisible();
});
