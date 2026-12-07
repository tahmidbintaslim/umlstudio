#!/usr/bin/env node
// umlstudio: render diagram files to SVG/PNG and print a link to edit each one in UML Studio.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { basename, dirname, extname, join } from "node:path";
import { parseArgs } from "node:util";
import { detect, editLink, render } from "../lib/core.js";

const HELP = `Usage: umlstudio <files...> [options]

Render PlantUML, Mermaid, D2, BPMN, Graphviz and Excalidraw files to images.
Use "-" to read from stdin and write the image to stdout.

Options:
  -f, --format <svg|png>  Output format (default: svg)
  -o, --out <dir>         Output directory (default: next to each input)
  -l, --link              Only print the "edit in UML Studio" link, don't render
      --server <url>      Kroki server for D2/BPMN/Graphviz, and Mermaid when set (default: https://kroki.io; Mermaid uses mermaid.ink)
      --plantuml-server <url>  PlantUML server (default: https://www.plantuml.com/plantuml)
  -h, --help              Show this help

Examples:
  npx umlstudio docs/*.puml
  npx umlstudio architecture.mmd -f png -o images
  cat flow.d2 | npx umlstudio - > flow.svg`;

let args;
try {
  args = parseArgs({
    allowPositionals: true,
    options: {
      format: { type: "string", short: "f", default: "svg" },
      out: { type: "string", short: "o" },
      link: { type: "boolean", short: "l" },
      server: { type: "string", default: process.env.KROKI_SERVER || "https://kroki.io" },
      "plantuml-server": { type: "string", default: process.env.PLANTUML_SERVER || "https://www.plantuml.com/plantuml" },
      help: { type: "boolean", short: "h" },
    },
  });
} catch (e) {
  console.error(`${e.message}\n\n${HELP}`);
  process.exit(2);
}
const { values: opt, positionals: files } = args;
if (opt.help || !files.length) { console.log(HELP); process.exit(opt.help ? 0 : 2); }
if (!["svg", "png"].includes(opt.format)) { console.error(`Unknown format "${opt.format}" (use svg or png)`); process.exit(2); }

let failed = 0;
for (const file of files) {
  const stdin = file === "-";
  try {
    const src = readFileSync(stdin ? 0 : file, "utf8");
    if (opt.link) { console.log(stdin ? editLink(src) : `${file}  ${editLink(src)}`); continue; }
    const lang = detect(src, stdin ? "" : file);
    const image = await render(src, lang, opt.format, { server: opt.server, plantumlServer: opt["plantuml-server"] });
    if (stdin) { process.stdout.write(image); continue; }
    const dir = opt.out ?? dirname(file);
    mkdirSync(dir, { recursive: true });
    const out = join(dir, `${basename(file, extname(file))}.${opt.format}`);
    writeFileSync(out, image);
    // Excalidraw scenes are too large for a URL, so they get no edit link.
    console.log(`✓ ${file} → ${out}${lang === "excalidraw" ? "" : `\n  edit: ${editLink(src)}`}`);
  } catch (e) {
    failed++;
    console.error(`✗ ${stdin ? "stdin" : file}: ${e.message}`);
  }
}
process.exit(failed ? 1 : 0);
