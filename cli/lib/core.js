// Shared logic: language detection (mirrors src/lib/lang.ts), share-link encoding, Kroki rendering.
import { deflateRawSync, deflateSync } from "node:zlib";

export const APP_URL = "https://umlstudio.tahmid.space";

const MERMAID_START =
  /^\s*(?:%%[^\n]*\n\s*)*(?:---[\s\S]*?---\s*)?(?:graph|flowchart|sequenceDiagram|classDiagram|stateDiagram(?:-v2)?|erDiagram|journey|gantt|pie|quadrantChart|requirementDiagram|gitGraph|C4Context|C4Container|C4Component|C4Dynamic|C4Deployment|mindmap|timeline|sankey-beta|xychart-beta|block-beta|packet-beta|kanban|architecture-beta|radar-beta|treemap-beta)\b/;
const D2_START = /^\s*(?:#\s*d2\b|direction\s*:)/i;
const BPMN_START = /^\s*(?:<\?xml[^>]*>\s*)?(?:<!--[\s\S]*?-->\s*)*<(?:[\w-]+:)?definitions\b/;
const EXCALIDRAW = /^\s*\{\s*"type"\s*:\s*"excalidraw"/;

const DOT_START = /^\s*(?:@startdot\b|(?:(?:\/\/|#)[^\n]*\n\s*|\/\*[\s\S]*?\*\/\s*)*(?:strict\s+)?(?:di)?graph(?:[ \t]+(?:"[^"\n]*"|\w+))?\s*\{)/;

// Extension wins when it is unambiguous; otherwise detect from the text like the web app does.
export function detect(src, file = "") {
  const ext = file.toLowerCase().split(".").pop();
  if (ext === "mmd" || ext === "mermaid") return "mermaid";
  if (ext === "d2") return "d2";
  if (ext === "bpmn") return "bpmn";
  if (ext === "excalidraw" || EXCALIDRAW.test(src)) return "excalidraw";
  if (ext === "dot" || ext === "gv") return "graphviz";
  if (DOT_START.test(src)) return "graphviz";
  return MERMAID_START.test(src) ? "mermaid" : D2_START.test(src) ? "d2" : BPMN_START.test(src) ? "bpmn" : "plantuml";
}

// PlantUML's text encoding (deflate + custom base64), which UML Studio share links use for every language.
const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";
export function encode(src) {
  const bytes = deflateRawSync(Buffer.from(src, "utf8"), { level: 9 });
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const [b1, b2 = 0, b3 = 0] = [bytes[i], bytes[i + 1], bytes[i + 2]];
    const n = (b1 << 16) | (b2 << 8) | b3;
    out += ALPHABET[(n >> 18) & 63] + ALPHABET[(n >> 12) & 63] + ALPHABET[(n >> 6) & 63] + ALPHABET[n & 63];
  }
  return out;
}

export const editLink = (src) => `${APP_URL}/app#${encode(src)}`;

const KROKI = "https://kroki.io";
const PLANTUML = "https://www.plantuml.com/plantuml";
// Public Kroki's Mermaid renderer is slow and its PNG output often fails, so Mermaid goes to mermaid.ink
// unless a self-hosted Kroki is configured (keeping private diagrams on the user's own server).
const viaMermaidInk = (lang, server) => lang === "mermaid" && server.replace(/\/$/, "") === KROKI;

// Reject credentials, fragments and queries in renderer base URLs. Plain HTTP is
// allowed only for explicit loopback renderers, where no network transit occurs.
export function rendererBase(value) {
  const url = new URL(value);
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && loopback))
    throw new Error("Renderer must use HTTPS (HTTP is allowed only on loopback)");
  if (url.username || url.password || url.search || url.hash)
    throw new Error("Renderer URL must not contain credentials, query or fragment");
  return url.href.replace(/\/$/, "");
}

// The PlantUML server no longer draws @startdot; Graphviz gets the DOT inside it. The first line stays (empty) to keep error lines right.
const body = (src, lang) => (lang === "graphviz" ? src.replace(/^\s*@startdot[^\n]*/, "").replace(/@enddot\s*$/, "") : src);

// Public GET URL of the rendered image, for Markdown embeds.
export function imageUrl(src, lang, format = "svg", { server = KROKI, plantumlServer = PLANTUML } = {}) {
  if (lang === "plantuml") return `${rendererBase(plantumlServer)}/${format}/${encode(src)}`;
  server = rendererBase(server);
  if (viaMermaidInk(lang, server)) {
    const code = "pako:" + deflateSync(Buffer.from(JSON.stringify({ code: src }), "utf8"), { level: 9 }).toString("base64url");
    return format === "png" ? `https://mermaid.ink/img/${code}?type=png` : `https://mermaid.ink/svg/${code}`;
  }
  // Kroki's GET format: zlib deflate + base64url.
  return `${server.replace(/\/$/, "")}/${lang}/${format}/${deflateSync(Buffer.from(body(src, lang), "utf8"), { level: 9 }).toString("base64url")}`;
}

// D2, BPMN and Excalidraw only render to SVG on Kroki.
export const SVG_ONLY = new Set(["d2", "bpmn", "excalidraw"]);

// PlantUML renders on the PlantUML server (same output as the web app), Mermaid on mermaid.ink, everything else on Kroki.
export async function render(src, lang, format = "svg", { server = KROKI, plantumlServer = PLANTUML } = {}) {
  if (format === "png" && SVG_ONLY.has(lang)) throw new Error(`${lang} can only be rendered as SVG`);
  if (lang !== "plantuml") server = rendererBase(server);
  const res = lang === "plantuml" || viaMermaidInk(lang, server)
    ? await fetch(imageUrl(src, lang, format, { server, plantumlServer }), { redirect: "error", signal: AbortSignal.timeout(30_000) })
    : await fetch(`${server.replace(/\/$/, "")}/${lang}/${format}`, { method: "POST", body: body(src, lang), headers: { "Content-Type": "text/plain" }, redirect: "error", signal: AbortSignal.timeout(30_000) });
  // The PlantUML server can answer a broken diagram with an error *image* (even status 200);
  // its headers carry the message and line.
  const pu = res.headers.get("x-plantuml-diagram-error");
  if (pu) {
    const line = res.headers.get("x-plantuml-diagram-error-line");
    throw new Error(`${pu}${line ? ` (line ${line})` : ""}`);
  }
  if (!res.ok) throw new Error((await res.text()).trim().slice(0, 500) || `render failed (${res.status})`);
  return Buffer.from(await res.arrayBuffer());
}
