// Run: node --experimental-strip-types src/lib/diagram-pages.test.mjs
import assert from "node:assert/strict";
import { DIAGRAM_PAGES } from "./diagram-pages.ts";
import { readFileSync } from "node:fs";
import { EXAMPLES, templateSlug } from "./examples.ts";

const names = new Set(EXAMPLES.map((e) => e.name));
const slugs = new Set();
for (const p of DIAGRAM_PAGES) {
  assert.ok(names.has(p.template), `${p.slug}: unknown template "${p.template}"`);
  assert.match(p.slug, /^[a-z0-9-]+$/, `${p.slug}: bad slug`);
  assert.ok(!slugs.has(p.slug), `${p.slug}: duplicate slug`);
  slugs.add(p.slug);
}
console.log(`diagram pages ok (${DIAGRAM_PAGES.length})`);

// Every template has a preview (node scripts/template-thumbs.mjs), and it shows a diagram, not a server notice.
for (const { name } of EXAMPLES) {
  const svg = readFileSync(new URL(`../../public/templates/${templateSlug(name)}.svg`, import.meta.url), "utf8");
  assert.ok(svg.length > 1500 && !/suppressed|Syntax Error/i.test(svg), `${name}: bad preview`);
}
