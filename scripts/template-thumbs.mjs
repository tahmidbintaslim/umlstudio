// Previews for the template picker and gallery: public/templates/<slug>.svg, drawn by the app itself.
// Run after changing src/lib/examples.ts, with the app running: node scripts/template-thumbs.mjs [url]
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { EXAMPLES, templateSlug } from "../src/lib/examples.ts";

const base = process.argv[2] || "http://localhost:3000";
const only = process.argv.slice(3);
const browser = await chromium.launch();
const context = await browser.newContext();
await context.addCookies(JSON.parse(process.env.THUMB_COOKIES || "[]"));
for (const ex of EXAMPLES) {
  if (only.length && !only.includes(ex.name)) continue;
  const page = await context.newPage();
  await page.addInitScript((source) => {
    localStorage.setItem("umlstudio:analytics", "no");
    localStorage.setItem("umlstudio:draft", JSON.stringify({ id: "thumb", title: "Template", source }));
  }, ex.source);
  await page.goto(`${base}/app`);
  const svg = await page.locator('img[alt="Template diagram"]').getAttribute("src", { timeout: 60_000 })
    .then((src) => page.evaluate((u) => fetch(u).then((r) => r.text()), src));
  // PlantUML embeds the whole source as a comment or processing instruction; the picture doesn't need it.
  writeFileSync(`public/templates/${templateSlug(ex.name)}.svg`, svg.replace(/<!--[\s\S]*?-->|<\?plantuml[\s\S]*?\?>/g, "").trim() + "\n");
  console.log(ex.name, Math.round(svg.length / 1024), "KB");
  await page.close();
}
await browser.close();
