// Run: node --experimental-strip-types src/lib/share.test.mjs
import assert from "node:assert/strict";
import plantumlEncoder from "plantuml-encoder";
import { parseShareHash, shareHash } from "./share.ts";

const src = "@startuml\nA -> B : héllo & ভালো\n@enduml";
assert.deepEqual(parseShareHash("#" + shareHash(src, "Login & sign-up = ok? #1")), { source: src, title: "Login & sign-up = ok? #1" });
assert.deepEqual(parseShareHash(plantumlEncoder.encode(src)), { source: src, title: undefined }); // links without a title
assert.equal(shareHash(src, "  "), plantumlEncoder.encode(src));
assert.equal(parseShareHash("#not a diagram"), null);
assert.equal(parseShareHash("#"), null);
console.log("share ok");
