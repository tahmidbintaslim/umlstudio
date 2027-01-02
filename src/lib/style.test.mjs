// Run: node --experimental-strip-types src/lib/style.test.mjs
import assert from "node:assert/strict";
import { setPlantUmlTheme, setMermaidTheme, toggleDirection, errorLine, toggleElk, usesElk, findLabel, renameLabel } from "./style.ts";

const pu = "@startuml\nA -> B\n@enduml";
assert.equal(setPlantUmlTheme(pu, "mono"), "@startuml\n!theme mono\nA -> B\n@enduml");
assert.equal(setPlantUmlTheme(setPlantUmlTheme(pu, "mono"), "vibrant"), "@startuml\n!theme vibrant\nA -> B\n@enduml");
assert.equal(setPlantUmlTheme(setPlantUmlTheme(pu, "mono"), null), pu);

const mm = "flowchart TD\n A --> B";
assert.equal(setMermaidTheme(mm, "forest"), '%%{init: {"theme":"forest"}}%%\n' + mm);
assert.equal(setMermaidTheme(setMermaidTheme(mm, "forest"), "hand-drawn"), '%%{init: {"theme":"forest","look":"handDrawn"}}%%\n' + mm);
assert.equal(toggleElk(mm), '%%{init: {"layout":"elk"}}%%\n' + mm);
assert.ok(usesElk(toggleElk(mm)));
assert.equal(toggleElk(toggleElk(mm)), mm);
assert.equal(setMermaidTheme(toggleElk(mm), "dark"), '%%{init: {"layout":"elk","theme":"dark"}}%%\n' + mm);
assert.equal(setMermaidTheme("%%{init: {'theme':'forest'}}%%\n" + mm, "default"), mm);
assert.equal(setMermaidTheme(setMermaidTheme(mm, "dark"), "default"), mm);

assert.equal(toggleDirection(mm, "mermaid"), "flowchart LR\n A --> B");
assert.equal(toggleDirection("flowchart LR\n A --> B", "mermaid"), mm);
assert.equal(toggleDirection('%%{init: {"theme":"dark"}}%%\ngraph TB\n a-->b', "mermaid"), '%%{init: {"theme":"dark"}}%%\ngraph LR\n a-->b');
assert.equal(toggleDirection("sequenceDiagram\n A->>B: hi", "mermaid"), null);
assert.equal(toggleDirection(pu, "plantuml"), "@startuml\nleft to right direction\nA -> B\n@enduml");
assert.equal(toggleDirection(toggleDirection(pu, "plantuml"), "plantuml"), pu);
assert.equal(toggleDirection("@startuml\nactor User\nparticipant App\nUser -> App : login\n@enduml", "plantuml"), null);
assert.equal(toggleDirection("@startuml\nAlice -> Bob : hi\n@enduml", "plantuml"), null);
assert.equal(toggleDirection("@startuml\nstart\n:Do it;\nstop\n@enduml", "plantuml"), null);
assert.equal(toggleDirection("@startuml\nclass A\nA -> B : uses\n@enduml", "plantuml"), "@startuml\nleft to right direction\nclass A\nA -> B : uses\n@enduml");
assert.equal(toggleDirection("@startmindmap\n* a\n@endmindmap", "plantuml"), null);
assert.equal(toggleDirection("@startdot\ndigraph G {\n  rankdir=LR\n}\n@enddot", "graphviz"), "@startdot\ndigraph G {\n  rankdir=TB\n}\n@enddot");
assert.equal(toggleDirection("@startdot\ndigraph G {\n a -> b\n}\n@enddot", "graphviz"), "@startdot\ndigraph G {\n  rankdir=LR\n a -> b\n}\n@enddot");
assert.equal(toggleDirection("# d2\ndirection: right\na -> b", "d2"), "# d2\ndirection: down\na -> b");
assert.equal(toggleDirection("# d2\na -> b", "d2"), "# d2\ndirection: right\na -> b");
assert.equal(toggleDirection("<definitions/>", "bpmn"), null);

assert.equal(errorLine("Parse error on line 3:\n..."), 3);
assert.equal(errorLine("err: failed to compile -: -:2:9: maps must be terminated"), 2);
assert.equal(errorLine("Syntax error on line 12"), 12);
assert.equal(errorLine("boom"), null);
assert.equal(errorLine(undefined), null);
const code = "flowchart TD\n  A[User request] --> B{Auth?}\n  B --> AuthService";
assert.deepEqual(findLabel(code, "User request"), { from: code.indexOf("User"), to: code.indexOf("User") + 12 });

assert.equal(code.slice(findLabel(code, "Auth?").from, findLabel(code, "Auth?").to), "Auth?");
assert.equal(findLabel(code, "Missing"), null);
assert.equal(findLabel(code, "User request\nsecond line").from, code.indexOf("User"));
assert.equal(renameLabel(code, "Auth?", "Signed in?"), code.replace("Auth?", "Signed in?"));
assert.equal(renameLabel("A -> B : A\nAB -> A", "A", "Alice"), "Alice -> B : Alice\nAB -> Alice");
console.log("style ok");

// PlantUML draws a yellow warning box for skinparams it no longer supports; AI output must not carry them.
{
  const { dropIgnoredSkinparams } = await import("./style.ts");
  const code = "@startuml\nautonumber\nskinparam BoxPadding 10\n  skinparam ParticipantPadding 10\nA -> B\n@enduml";
  const svg = `<text>'skinparam ParticipantPadding' is ignored: use a style instead</text>`;
  assert.equal(dropIgnoredSkinparams(code, svg), "@startuml\nautonumber\nskinparam BoxPadding 10\nA -> B\n@enduml");
  assert.equal(dropIgnoredSkinparams(code, "<svg/>"), code);
  assert.equal(dropIgnoredSkinparams("skinparam participantpadding 5\nA -> B", svg), "A -> B");
}
