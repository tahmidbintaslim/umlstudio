export type Lang = "plantuml" | "mermaid" | "graphviz" | "d2" | "bpmn";
export type Kind = Lang | "excalidraw";

// Mermaid sources open with a diagram keyword (optionally after %% comments or a --- config block);
// everything else is treated as PlantUML. Detecting from text means no schema or share-link changes.
const MERMAID_START =
  /^\s*(?:%%[^\n]*\n\s*)*(?:---[\s\S]*?---\s*)?(?:graph|flowchart|sequenceDiagram|classDiagram|stateDiagram(?:-v2)?|erDiagram|journey|gantt|pie|quadrantChart|requirementDiagram|gitGraph|C4Context|C4Container|C4Component|C4Dynamic|C4Deployment|mindmap|timeline|sankey-beta|xychart-beta|block-beta|packet-beta|kanban|architecture-beta|radar-beta|treemap-beta)\b/;

// D2 has no opening keyword, so D2 sources start with a "# d2" comment (or a top-level direction:).
const D2_START = /^\s*(?:#\s*d2\b|direction\s*:)/i;
const BPMN_START = /^\s*(?:<\?xml[^>]*>\s*)?(?:<!--[\s\S]*?-->\s*)*<(?:[\w-]+:)?definitions\b/;

// Raw DOT, or DOT in PlantUML's @startdot wrapper. Checked before Mermaid, which also has "graph" (never followed by a brace).
const DOT_START = /^\s*(?:@startdot\b|(?:(?:\/\/|#)[^\n]*\n\s*|\/\*[\s\S]*?\*\/\s*)*(?:strict\s+)?(?:di)?graph(?:[ \t]+(?:"[^"\n]*"|\w+))?\s*\{)/;

export const detectLang = (src: string): Lang =>
  DOT_START.test(src) ? "graphviz" : MERMAID_START.test(src) ? "mermaid" : D2_START.test(src) ? "d2" : BPMN_START.test(src) ? "bpmn" : "plantuml";

// Whiteboard scenes are stored as Excalidraw JSON in the same diagrams table.
export const detectKind = (src: string): Kind =>
  /^\s*\{\s*"type"\s*:\s*"excalidraw"/.test(src) ? "excalidraw" : detectLang(src);
