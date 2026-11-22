// Run: node --experimental-strip-types cli/test.mjs (repo-only; not published)
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { detect, editLink, encode, SVG_ONLY } from "./lib/core.js";
import { detectLang } from "../src/lib/lang.ts";
import { EXAMPLES } from "../src/lib/examples.ts";

const { decode } = createRequire(import.meta.url)("plantuml-encoder");

// Share links must decode with the same decoder the web app uses.
for (const s of ["@startuml\nA -> B : héllo ✓\n@enduml", "flowchart TD\n A-->B", "x", "ab", "abc"])
  assert.equal(decode(encode(s)), s);
for (const ex of EXAMPLES) assert.equal(decode(encode(ex.source)), ex.source, ex.name);
assert.ok(editLink("a").startsWith("https://umlstudio.vercel.app/app#"));

// Detection agrees with the web app for every template.
for (const ex of EXAMPLES) assert.equal(detect(ex.source), detectLang(ex.source), ex.name);
assert.equal(detect("A -> B", "x.mmd"), "mermaid");
assert.equal(detect("digraph { a -> b }", "g.dot"), "graphviz");
assert.equal(detect('{"type":"excalidraw","elements":[]}', "s.json"), "excalidraw");
assert.ok(SVG_ONLY.has("d2") && !SVG_ONLY.has("plantuml"));
console.log("cli ok");
