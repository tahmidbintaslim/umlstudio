// Syntax cheat sheet: the building blocks students look up most, inserted at the cursor.
import type { Lang } from "./lang";

export const SNIPPETS: Record<Lang, [label: string, code: string][]> = {
  plantuml: [
    ["Participant / actor", "actor User\nparticipant \"Web App\" as App\ndatabase DB\n"],
    ["Message + reply", "User -> App : request\nApp --> User : response\n"],
    ["Alt / else", "alt success\n  App -> User : ok\nelse failure\n  App -> User : error\nend\n"],
    ["Loop", "loop every minute\n  App -> DB : poll\nend\n"],
    ["Class with members", "class Order {\n  -id: UUID\n  +total(): Money\n}\n"],
    ["Inheritance / interface", "Animal <|-- Dog\nPayable <|.. Invoice\n"],
    ["Composition / aggregation", "Car *-- \"4\" Wheel : has\nTeam o-- \"*\" Player\n"],
    ["Association with multiplicity", "Customer \"1\" -- \"0..*\" Order : places\n"],
    ["Note", "note right of App : explanation\n"],
    ["Package / group", "package \"Billing\" {\n  class Invoice\n}\n"],
    ["Activity step / decision", "start\n:Do something;\nif (ok?) then (yes)\n  :Continue;\nelse (no)\n  :Retry;\nendif\nstop\n"],
  ],
  mermaid: [
    ["Flowchart nodes", "  A[Box] --> B(Rounded)\n  B --> C{Decision}\n  C -->|yes| D[(Database)]\n"],
    ["Subgraph", "  subgraph Backend\n    API --> DB\n  end\n"],
    ["Sequence message", "  User->>App: request\n  App-->>User: response\n"],
    ["Sequence alt", "  alt success\n    App-->>User: ok\n  else failure\n    App-->>User: error\n  end\n"],
    ["Class relation", "  Animal <|-- Dog\n  Car *-- Wheel\n  Team o-- Player\n"],
    ["ER relation", "  CUSTOMER ||--o{ ORDER : places\n"],
    ["Note", "  Note right of App: explanation\n"],
    ["Style a node", "  style A fill:#e0e7ff,stroke:#6366f1\n"],
  ],
  graphviz: [
    ["Node", "  api [label=\"API\", shape=box]\n"],
    ["Edge with label", "  api -> db [label=\"reads\"]\n"],
    ["Group (cluster)", "  subgraph cluster_backend {\n    label=\"Backend\"\n    api; worker\n  }\n"],
    ["Left to right", "  rankdir=LR\n"],
    ["Default style", "  node [shape=box, style=\"rounded,filled\", fillcolor=\"#eef2ff\"]\n"],
    ["Same row", "  { rank=same; api; worker }\n"],
  ],
  d2: [
    ["Connection with label", "a -> b: calls\n"],
    ["Container", "backend: {\n  api -> db\n}\n"],
    ["Shapes", "user: { shape: person }\ndb: { shape: cylinder }\nqueue: { shape: queue }\n"],
    ["SQL table", "users: {\n  shape: sql_table\n  id: int {constraint: primary_key}\n}\n"],
    ["Style", "a.style.fill: \"#e0e7ff\"\n"],
  ],
  bpmn: [
    ["Task", "<bpmn:task id=\"task2\" name=\"New task\" />\n"],
    ["Sequence flow", "<bpmn:sequenceFlow id=\"flow9\" sourceRef=\"a\" targetRef=\"b\" />\n"],
  ],
};
