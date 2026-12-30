import test from "node:test";
import assert from "node:assert/strict";
import { layoutSequence, parseSequence, penBox, MAX_PEOPLE } from "./sketch.ts";

test("reads arrows in both directions, quoted names and Bengali", () => {
  const s = parseSequence('@startuml\nAna -> Shop: order\nAna <-- Shop: receipt\n"Card API" -> রহিম: ঠিক আছে\n@enduml');
  assert.deepEqual(s.people, ["Ana", "Shop", "Card API", "রহিম"]);
  assert.deepEqual(s.messages.slice(0, 2), [
    { from: 0, to: 1, text: "order", dashed: false },
    { from: 1, to: 0, text: "receipt", dashed: true },
  ]);
  assert.equal(s.messages[2].text, "ঠিক আছে");
  assert.equal(s.skipped, null);
});

test("points at the first line that is not an arrow and keeps the rest", () => {
  const s = parseSequence("Ana -> Shop: order\nhello\nShop -> Ana");
  assert.equal(s.skipped, 2);
  assert.equal(s.messages.length, 2);
});

test("stops adding people at the limit", () => {
  const s = parseSequence(Array.from({ length: 9 }, (_, i) => `P${i} -> P${i + 1}`).join("\n"));
  assert.ok(s.people.length <= MAX_PEOPLE);
  assert.ok(s.messages.every((m) => m.to < s.people.length && m.from < s.people.length));
});

test("columns fit their text and drawing is repeatable", () => {
  const s = parseSequence("A -> B: a rather long message here\nB -> C: ok");
  const { xs } = layoutSequence(s);
  assert.ok(xs[1] - xs[0] > xs[2] - xs[1]);
  assert.equal(penBox(0, 0, 10, 10, 3), penBox(0, 0, 10, 10, 3));
  assert.equal(layoutSequence(parseSequence("")).xs.length, 0);
});
