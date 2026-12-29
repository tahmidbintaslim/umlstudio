// Run: node --experimental-strip-types cli/test.mjs (repo-only; not published)
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { detect, editLink, encode, imageUrl, render, SVG_ONLY } from "./lib/core.js";
import { inflateSync } from "node:zlib";
import { detectLang } from "../src/lib/lang.ts";
import { EXAMPLES } from "../src/lib/examples.ts";

const { decode } = createRequire(import.meta.url)("plantuml-encoder");

// Share links must decode with the same decoder the web app uses.
for (const s of ["@startuml\nA -> B : héllo ✓\n@enduml", "flowchart TD\n A-->B", "x", "ab", "abc"])
  assert.equal(decode(encode(s)), s);
for (const ex of EXAMPLES) assert.equal(decode(encode(ex.source)), ex.source, ex.name);
assert.ok(editLink("a").startsWith("https://umlstudio.tahmid.space/app#"));

// Detection agrees with the web app for every template.
for (const ex of EXAMPLES) assert.equal(detect(ex.source), detectLang(ex.source), ex.name);
assert.equal(detect("A -> B", "x.mmd"), "mermaid");
assert.equal(detect("digraph { a -> b }", "g.dot"), "graphviz");
assert.equal(detect("@startdot\ndigraph { a -> b }\n@enddot"), "graphviz");
assert.equal(detect("graph TD\n A{ok?} --> B"), "mermaid");
assert.equal(imageUrl("@startdot\ndigraph { a -> b }\n@enddot", "graphviz"), imageUrl("\ndigraph { a -> b }\n", "graphviz"));
assert.equal(detect('{"type":"excalidraw","elements":[]}', "s.json"), "excalidraw");
assert.ok(SVG_ONLY.has("d2") && !SVG_ONLY.has("plantuml"));
// Image URLs round-trip: PlantUML via its encoder, Kroki via zlib + base64url.
assert.equal(decode(imageUrl("@startuml\nA -> B\n@enduml", "plantuml").split("/").pop()), "@startuml\nA -> B\n@enduml");
const k = imageUrl("digraph { a -> b }", "graphviz", "png");
assert.ok(k.startsWith("https://kroki.io/graphviz/png/"));
assert.equal(inflateSync(Buffer.from(k.split("/").pop(), "base64url")).toString(), "digraph { a -> b }");
// Mermaid uses mermaid.ink ("pako:" + zlib JSON) unless a self-hosted Kroki is set.
const m = imageUrl("graph TD\n A-->B", "mermaid", "png");
assert.equal(JSON.parse(inflateSync(Buffer.from(m.match(/pako:([^?]+)/)[1], "base64url"))).code, "graph TD\n A-->B");
assert.ok(imageUrl("graph TD", "mermaid", "svg", { server: "http://localhost:8000" }).startsWith("http://localhost:8000/mermaid/svg/"));
console.log("cli ok");

// Security regressions: no diagram source leaves the process for rejected URLs.
const originalFetch = globalThis.fetch;
let calls = 0;
try {
  globalThis.fetch = async (_url, options) => {
    calls++;
    assert.equal(options.redirect, "error");
    return new Response("test image");
  };
  for (const server of ["http://example.com", "file:///tmp/render", "https://user:pass@example.com", "https://example.com/?x=1", "https://example.com/#fragment"]) {
    assert.throws(() => imageUrl("private", "graphviz", "svg", { server }));
    await assert.rejects(render("private", "graphviz", "svg", { server }));
    await assert.rejects(render("private", "plantuml", "svg", { plantumlServer: server }));
  }
  assert.equal(calls, 0);
  await render("private", "graphviz", "svg", { server: "http://localhost:8000" });
  await render("private", "plantuml", "svg");
  assert.equal(calls, 2);
} finally { globalThis.fetch = originalFetch; }
console.log("renderer security regressions ok");
