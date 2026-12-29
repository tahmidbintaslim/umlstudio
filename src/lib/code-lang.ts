import { StreamLanguage } from "@codemirror/language";
import type { Lang } from "./lang";

// Suggestions while typing: the language's keywords plus names already used in the diagram.
type Ctx = { explicit: boolean; pos: number; matchBefore: (r: RegExp) => { from: number; text: string } | null; state: { doc: { toString(): string; lineAt(pos: number): { from: number; text: string } } } };
const suggest = (keywords: Iterable<string>) => {
  const words = [...keywords];
  return (ctx: Ctx) => {
    const w = ctx.matchBefore(/[@!]?\w+/);
    if (!w || (w.text.length < 2 && !ctx.explicit)) return null;
    const line = ctx.state.doc.lineAt(ctx.pos), before = line.text.slice(0, w.from - line.from);
    // Labels and comments are prose; a popup there would swallow Enter.
    if (/:|^\s*(?:'|%%|#)/.test(before) || (before.match(/"/g)?.length ?? 0) % 2) return null;
    const doc = ctx.state.doc.toString();
    const names = new Set((doc.slice(0, w.from) + " " + doc.slice(ctx.pos)).match(/[A-Za-z_]\w{2,}/g));
    if (words.includes(w.text) || names.has(w.text)) return null; // already complete
    words.forEach((k) => names.delete(k));
    return { from: w.from, options: [...words.map((label) => ({ label, type: "keyword" })), ...[...names].map((label) => ({ label, type: "variable", boost: 1 }))] };
  };
};

// Lightweight PlantUML highlighter: directives, keywords, strings, colors, arrows, comments.
const KEYWORDS = new Set(
  ("actor participant boundary control entity database collections queue usecase class interface abstract enum " +
    "annotation package namespace node folder frame cloud component rectangle note end title skin skinparam as of " +
    "left right top bottom over activate deactivate destroy alt else opt loop par break critical group ref box " +
    "if then elseif endif while endwhile repeat fork start stop return state autonumber hide show header footer " +
    "legend endlegend newpage direction to project starts lasts happens at")
    .split(" "),
);

const PU_DIRECTIVES = "@startuml @enduml @startmindmap @endmindmap @startgantt @endgantt @startjson @endjson @startwbs @endwbs !theme !include !define !procedure !endprocedure".split(" ");

const plantuml = StreamLanguage.define<{ inBlockComment: boolean }>({
  name: "plantuml",
  startState: () => ({ inBlockComment: false }),
  token(stream, state) {
    if (state.inBlockComment) {
      if (stream.skipTo("'/")) { stream.match("'/"); state.inBlockComment = false; } else stream.skipToEnd();
      return "comment";
    }
    if (stream.match("/'")) { state.inBlockComment = true; return "comment"; }
    if (stream.sol() && stream.match(/^\s*'.*/)) return "comment";
    if (stream.match(/^@\w+/)) return "meta";
    if (stream.match(/^!\w+/)) return "processingInstruction";
    if (stream.match(/^"(?:[^"\\]|\\.)*"?/)) return "string";
    if (stream.match(/^#[\w]+/)) return "atom";
    if (stream.match(/^[-.=<>|*o\\/[\]#]{2,}/)) return "operator";
    if (stream.match(/^:/)) { stream.skipToEnd(); return "string"; } // message labels
    if (stream.match(/^\w+/)) return KEYWORDS.has(stream.current().toLowerCase()) ? "keyword" : "variableName";
    stream.next();
    return null;
  },
  languageData: { commentTokens: { line: "'" }, autocomplete: suggest([...KEYWORDS, ...PU_DIRECTIVES]) },
});

// Mermaid and D2 share a token shape: line comments, strings, arrows, labels after ":", keywords.
const simple = (name: string, comment: string, keywords: string) => {
  const words = new Set(keywords.split(" "));
  const line = new RegExp(`^${comment}.*`);
  return StreamLanguage.define({
    name,
    token(stream) {
      if (stream.match(line)) return "comment";
      if (stream.match(/^"(?:[^"\\]|\\.)*"?/)) return "string";
      if (stream.match(/^:/)) return "operator";
      if (stream.match(/^[-.=<>|ox~*&]{2,}(?![\w])/)) return "operator";
      if (stream.match(/^@?[\w]+(?:-(?:v2|beta)\b)?/)) return words.has(stream.current()) ? "keyword" : "variableName";
      stream.next();
      return null;
    },
    languageData: { commentTokens: { line: comment }, autocomplete: suggest(words) },
  });
};

const mermaid = simple("mermaid", "%%",
  "flowchart graph sequenceDiagram classDiagram stateDiagram-v2 erDiagram gantt pie mindmap timeline gitGraph journey quadrantChart requirementDiagram kanban " +
  "TD TB LR RL BT subgraph end direction style classDef class click linkStyle participant actor autonumber activate deactivate loop alt else opt par and critical break rect Note over left right of as " +
  "state title section dateFormat axisFormat done active crit after commit branch checkout merge PK FK UK");
const d2 = simple("d2", "#",
  "direction right left up down shape label style icon near width height link tooltip constraint primary_key foreign_key unique " +
  "rectangle square page parallelogram document cylinder queue package step callout stored_data person diamond oval circle hexagon cloud text code class sql_table image sequence_diagram " +
  "fill stroke stroke-width stroke-dash opacity border-radius shadow multiple animated bold");

const graphviz = simple("graphviz", "//",
  "@startdot @enddot strict graph digraph subgraph node edge rankdir LR TB RL BT label shape style color fillcolor fontname fontsize fontcolor bgcolor splines ranksep nodesep rank same penwidth arrowhead arrowtail dir weight constraint " +
  "box ellipse circle doublecircle diamond cylinder component folder note record plaintext filled rounded dashed dotted bold ortho");

const bpmn = StreamLanguage.define<{ inTag: boolean }>({
  name: "bpmn",
  startState: () => ({ inTag: false }),
  token(stream, state) {
    if (stream.match(/^<!--.*?(?:-->|$)/)) return "comment";
    if (stream.match(/^<[/?]?[\w:.-]*/)) { state.inTag = true; return "keyword"; }
    if (state.inTag && stream.match(/^[/?]?>/)) { state.inTag = false; return "keyword"; }
    if (state.inTag && stream.match(/^"[^"]*"?/)) return "string";
    if (state.inTag && stream.match(/^[\w:.-]+/)) return "variableName";
    stream.next();
    return null;
  },
});

export const codeLang: Record<Lang, typeof mermaid | typeof plantuml | typeof bpmn> = { plantuml, mermaid, graphviz, d2, bpmn };
