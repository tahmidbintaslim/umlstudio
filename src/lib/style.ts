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

const MM_INIT = /^[ \t]*%%\{\s*init[\s\S]*?\}%%[ \t]*\n?/m;

// "hand-drawn" is Mermaid's sketch look; anything else is a built-in theme.
export function setMermaidTheme(src: string, theme: string): string {
  const clean = src.replace(MM_INIT, "");
  if (theme === "default") return clean;
  const cfg = theme === "hand-drawn" ? { look: "handDrawn" } : { theme };
  return `%%{init: ${JSON.stringify(cfg)}}%%\n${clean}`;
}

// Swap vertical/horizontal layout. Returns null when the language/diagram has no direction to swap.
export function toggleDirection(src: string, lang: Lang): string | null {
  if (lang === "mermaid") {
    const m = /^(\s*(?:%%[^\n]*\n\s*)*(?:---[\s\S]*?---\s*)?(?:flowchart|graph))[ \t]+(TB|TD|BT|LR|RL)\b/.exec(src);
    if (!m) return null;
    return src.replace(m[0], `${m[1]} ${/LR|RL/.test(m[2]) ? "TD" : "LR"}`);
  }
  if (lang === "plantuml") {
    if (/@start(?:mindmap|gantt|json|yaml|wbs|salt)/.test(src)) return null;
    const dot = /rankdir\s*=\s*"?(LR|TB)"?/.exec(src);
    if (dot) return src.replace(dot[0], `rankdir=${dot[1] === "LR" ? "TB" : "LR"}`);
    if (/^@startdot/.test(src)) return src.replace(/(digraph[^{]*\{)/, "$1\n  rankdir=LR");
    // Sequence and activity diagrams ignore (or reject) "left to right direction".
    if (/^\s*(?:participant|boundary|control|collections|queue|activate|deactivate|autonumber)\b|^\s*(?:start|stop)\s*$|^\s*:[^\n]*;\s*$/m.test(src)
      || (/^\s*\S+\s*-+>>?\s*\S+\s*:/m.test(src) && !/^\s*(?:class|interface|abstract|enum|entity|usecase|component|package|node|rectangle|state|object)\b/m.test(src))) return null;
    const ltr = /^[ \t]*left to right direction[ \t]*\n?/m;
    return ltr.test(src) ? src.replace(ltr, "") : src.replace(PU_START, "$1left to right direction\n");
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
