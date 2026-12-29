import type { Lang } from "./lang";
import { renderKroki } from "./kroki";
import { renderUrl } from "./plantuml";

// Thrown when no renderer answered, so the UI doesn't blame the diagram for a network problem.
export class OfflineError extends Error {}

// Render any diagram to standalone SVG text. A broken diagram throws an Error with the reason and line.
export async function renderDiagram(src: string, lang: Lang, signal?: AbortSignal): Promise<string> {
  if (lang === "mermaid") return (await import("./mermaid")).renderMermaid(src);
  if (lang !== "plantuml") return renderKroki(lang, src, signal).catch(offline("the diagram renderer"));
  const res = await fetch(renderUrl(src, "svg"), { signal }).catch(offline("the PlantUML server"));
  const svg = await res.text();
  // The server draws errors as an image (sometimes with status 200); its text carries the line and reason.
  const line = /\[From string \(line (\d+)\) ?\]/.exec(svg)?.[1];
  if (line) {
    const reason = [...svg.matchAll(/<text[^>]*>([^<]+)/g)].at(-1)?.[1].replace(/\?? \(Assumed.*/, "") ?? "Syntax error";
    throw new Error(`Line ${line}: ${reason}`);
  }
  if (!res.ok) throw res.status >= 500 ? new OfflineError("The PlantUML server is having trouble. Your work is safe; try again in a moment.") : new Error("PlantUML could not draw this diagram.");
  return svg;
}

const offline = (what: string) => (e: Error): never => {
  // fetch rejects with TypeError when it can't connect; aborts and renderer messages pass through.
  throw e instanceof TypeError ? new OfflineError(`Could not reach ${what}. Check your connection; your work is safe.`) : e;
};
