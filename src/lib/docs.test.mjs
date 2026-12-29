// Run: node --experimental-strip-types src/lib/docs.test.mjs
import assert from "node:assert/strict";
import { listDocs, putDoc, readDraft, removeDoc, writeDraft } from "./docs.ts";

// Object-backed stand-in: like the real thing, its keys are enumerable and its methods are not.
const proto = {
  getItem(k) { return this[k] ?? null; }, setItem(k, v) { if (v.length > 5000) throw new Error("quota"); this[k] = String(v); }, removeItem(k) { delete this[k]; },
};
globalThis.localStorage = Object.create(proto);

assert.equal(putDoc({ id: "a", title: "A", source: "x" }), true);
await new Promise((r) => setTimeout(r, 5));
putDoc({ id: "b", title: "B", source: "y", cloudId: "c1" });
localStorage.setItem("umlstudio:doc:broken", "{");
localStorage.setItem("other", "1");
assert.deepEqual(listDocs().map((d) => d.id), ["b", "a"]); // newest first, broken entry skipped
assert.equal(listDocs()[0].cloudId, "c1");
assert.equal(putDoc({ id: "big", title: "", source: "z".repeat(6000) }), false); // full storage is reported
removeDoc("b");
assert.deepEqual(listDocs().map((d) => d.id), ["a"]);

assert.equal(readDraft(), null);
writeDraft({ id: "a", title: "", source: "x", dirty: true });
assert.deepEqual(readDraft(), { id: "a", title: "Untitled", source: "x", dirty: true });
console.log("docs ok");
