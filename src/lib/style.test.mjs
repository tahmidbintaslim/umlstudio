// Run: node --experimental-strip-types src/lib/style.test.mjs
import assert from "node:assert/strict";
import { setPlantUmlTheme, setMermaidTheme, toggleDirection, errorLine } from "./style.ts";

const pu = "@startuml\nA -> B\n@enduml";
assert.equal(setPlantUmlTheme(pu, "mono"), "@startuml\n!theme mono\nA -> B\n@enduml");
assert.equal(setPlantUmlTheme(setPlantUmlTheme(pu, "mono"), "vibrant"), "@startuml\n!theme vibrant\nA -> B\n@enduml");
assert.equal(setPlantUmlTheme(setPlantUmlTheme(pu, "mono"), null), pu);

const mm = "flowchart TD\n A --> B";
assert.equal(setMermaidTheme(mm, "forest"), '%%{init: {"theme":"forest"}}%%\n' + mm);
assert.equal(setMermaidTheme(setMermaidTheme(mm, "forest"), "hand-drawn"), '%%{init: {"look":"handDrawn"}}%%\n' + mm);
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
assert.equal(toggleDirection("@startdot\ndigraph G {\n  rankdir=LR\n}\n@enddot", "plantuml"), "@startdot\ndigraph G {\n  rankdir=TB\n}\n@enddot");
assert.equal(toggleDirection("@startdot\ndigraph G {\n a -> b\n}\n@enddot", "plantuml"), "@startdot\ndigraph G {\n  rankdir=LR\n a -> b\n}\n@enddot");
assert.equal(toggleDirection("# d2\ndirection: right\na -> b", "d2"), "# d2\ndirection: down\na -> b");
assert.equal(toggleDirection("# d2\na -> b", "d2"), "# d2\ndirection: right\na -> b");
assert.equal(toggleDirection("<definitions/>", "bpmn"), null);

assert.equal(errorLine("Parse error on line 3:\n..."), 3);
assert.equal(errorLine("err: failed to compile -: -:2:9: maps must be terminated"), 2);
assert.equal(errorLine("Syntax error on line 12"), 12);
assert.equal(errorLine("boom"), null);
assert.equal(errorLine(undefined), null);
console.log("style ok");
