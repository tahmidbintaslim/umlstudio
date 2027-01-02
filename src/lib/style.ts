// Text-level style edits: each returns new source, so themes and layout live in the diagram code
// and survive share links, saves and exports.
import type { Lang } from "./lang";

export const PLANTUML_THEMES = ["plain", "cerulean-outline", "materia", "mono", "sketchy-outline", "vibrant", "blueprint"];
export const MERMAID_THEMES = ["default", "neutral", "forest", "dark", "hand-drawn"];

const PU_START = /^(\s*@start\w+[^\n]*\n)/;
const PU_THEME = /^[ \t]*!theme[^\n]*\n?/m;

// null = remove the theme line.
export function setPlantUmlTheme(src: string, theme: string | null): string {
  const clean = src.replace(PU_THEME, "");
  if (!theme) return clean;
  const line = `!theme ${theme}\n`;
  return PU_START.test(clean) ? clean.replace(PU_START, `$1${line}`) : line + clean;
}

const MM_INIT = /^[ \t]*%%\{\s*init\s*:\s*([\s\S]*?)\}%%[ \t]*\n?/m;

// Merge keys into the %%{init}%% directive (null removes a key), so theme, look and layout combine.
export function setMermaidConfig(src: string, patch: Record<string, string | null>): string {
  const m = MM_INIT.exec(src);
  let cfg: Record<string, unknown> = {};
  try { if (m) cfg = JSON.parse(m[1].replace(/'/g, '"')); } catch {} // hand-written, non-JSON init: start over
  for (const [k, v] of Object.entries(patch)) if (v === null) delete cfg[k]; else cfg[k] = v;
  const clean = m ? src.replace(m[0], "") : src;
  return Object.keys(cfg).length ? `%%{init: ${JSON.stringify(cfg)}}%%\n${clean}` : clean;
}

// "hand-drawn" is Mermaid's sketch look and combines with a theme; "default" clears both.
export const setMermaidTheme = (src: string, theme: string) =>
  setMermaidConfig(src, theme === "hand-drawn" ? { look: "handDrawn" } : theme === "default" ? { theme: null, look: null } : { theme });

export const usesElk = (src: string) => /["']?layout["']?\s*:\s*["']?elk/.test(src);
export const toggleElk = (src: string) => setMermaidConfig(src, { layout: usesElk(src) ? null : "elk" });

// Swap vertical/horizontal layout. Returns null when the language/diagram has no direction to swap.
export function toggleDirection(src: string, lang: Lang): string | null {
  if (lang === "mermaid") {
    const m = /^(\s*(?:%%[^\n]*\n\s*)*(?:---[\s\S]*?---\s*)?(?:flowchart|graph))[ \t]+(TB|TD|BT|LR|RL)\b/.exec(src);
    if (!m) return null;
    return src.replace(m[0], `${m[1]} ${/LR|RL/.test(m[2]) ? "TD" : "LR"}`);
  }
  if (lang === "plantuml") {
    if (/@start(?:mindmap|gantt|json|yaml|wbs|salt)/.test(src)) return null;
    // Sequence and activity diagrams ignore (or reject) "left to right direction".
    if (/^\s*(?:participant|boundary|control|collections|queue|activate|deactivate|autonumber)\b|^\s*(?:start|stop)\s*$|^\s*:[^\n]*;\s*$/m.test(src)
      || (/^\s*\S+\s*-+>>?\s*\S+\s*:/m.test(src) && !/^\s*(?:class|interface|abstract|enum|entity|usecase|component|package|node|rectangle|state|object)\b/m.test(src))) return null;
    const ltr = /^[ \t]*left to right direction[ \t]*\n?/m;
    return ltr.test(src) ? src.replace(ltr, "") : src.replace(PU_START, "$1left to right direction\n");
  }
  if (lang === "graphviz") {
    const dot = /rankdir\s*=\s*"?(LR|TB)"?/.exec(src);
    if (dot) return src.replace(dot[0], `rankdir=${dot[1] === "LR" ? "TB" : "LR"}`);
    return src.replace(/(graph[^{]*\{)/, "$1\n  rankdir=LR");
  }
  if (lang === "d2") {
    const d = /^direction\s*:\s*(\w+)/m.exec(src);
    if (d) return src.replace(d[0], `direction: ${d[1] === "right" ? "down" : "right"}`);
    return src.replace(/^(\s*#\s*d2[^\n]*\n)?/, (h) => `${h}direction: right\n`);
  }
  return null;
}

// Line number from a renderer error message (Mermaid, PlantUML, D2), if it names one.
export function errorLine(msg?: string): number | null {
  const m = msg && (/line (\d+)/i.exec(msg) || /-:(\d+):\d+/.exec(msg));
  return m ? Number(m[1]) : null;
}

const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Where a label clicked in the preview lives in the source: first whole-word match of the text
// (or of its first line, for wrapped labels). Returns null when the text isn't in the code verbatim.
export function findLabel(src: string, text: string): { from: number; to: number } | null {
  for (const t of [text.trim(), text.trim().split(/\n/)[0].trim()]) {
    if (!t) continue;
    const m = new RegExp(`(^|[^\\w])(${esc(t)})(?![\\w])`).exec(src);
    if (m) return { from: m.index + m[1].length, to: m.index + m[1].length + t.length };
  }
  return null;
}

// Rename every whole-word occurrence, keeping ids and references consistent.
export const renameLabel = (src: string, from: string, to: string) =>
  src.replace(new RegExp(`(^|[^\\w])${esc(from)}(?![\\w])`, "g"), (_, pre) => pre + to);

/** Removes the skinparam lines that a PlantUML render (`svg`) reports as ignored; it draws a warning box for each. */
export function dropIgnoredSkinparams(code: string, svg: string): string {
  const ignored = new Set([...svg.matchAll(/'skinparam (\w+)' is ignored/g)].map((m) => m[1].toLowerCase()));
  if (!ignored.size) return code;
  return code
    .split("\n")
    .filter((line) => !ignored.has(line.match(/^\s*skinparam\s+(\w+)/i)?.[1].toLowerCase() ?? ""))
    .join("\n");
}
