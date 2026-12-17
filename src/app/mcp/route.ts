// Hosted MCP server (https://umlstudio.tahmid.space/mcp): lets ChatGPT, Claude, Cursor and other
// AI tools render diagrams-as-code and hand back an image plus an "edit in UML Studio" link.
// Public and stateless; rendering goes to the same PlantUML/Kroki servers the CLI uses.
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { detect, editLink, imageUrl, render, SVG_ONLY } from "../../../cli/lib/core.js";
import { EXAMPLES } from "@/lib/examples";
import { SNIPPETS } from "@/lib/snippets";

// Raw DOT (not @startdot, which PlantUML renders); requires the opening brace so Mermaid "graph TD" is not matched.
const DOT = /^\s*(strict\s+)?(di)?graph(\s+("[^"]*"|\w+))?\s*\{/;
const LANGS = ["plantuml", "mermaid", "graphviz", "d2", "bpmn"] as const;
const opts = {
  server: process.env.NEXT_PUBLIC_KROKI_SERVER || "https://kroki.io",
  plantumlServer: process.env.NEXT_PUBLIC_PLANTUML_SERVER || "https://www.plantuml.com/plantuml",
};

function server() {
  const s = new McpServer(
    { name: "umlstudio", title: "UML Studio", version: "1.0.0", websiteUrl: "https://umlstudio.tahmid.space" },
    { instructions: "Render PlantUML, Mermaid, Graphviz, D2 and BPMN diagrams. Write the diagram source yourself (call get_diagram_examples first if unsure of the syntax), then call render_diagram. Show the user the returned image and the edit link. If rendering fails, fix the source using the error and line number, and render again." },
  );

  s.registerTool(
    "render_diagram",
    {
      title: "Render diagram",
      description: "Render diagram-as-code (PlantUML, Mermaid, Graphviz/DOT, D2 or BPMN XML) to an image. Returns the image, a public image URL for Markdown, and a link that opens the diagram for editing in UML Studio. Errors include the message and line so you can fix the source.",
      inputSchema: z.object({
        source: z.string().min(1).max(50_000).describe("Full diagram source, e.g. @startuml…@enduml, a Mermaid diagram, a DOT digraph, D2 starting with '# d2', or BPMN XML"),
        language: z.enum(LANGS).optional().describe("Detected from the source when omitted"),
        format: z.enum(["png", "svg"]).default("png").describe("png is shown inline by most clients; D2 and BPMN are always SVG"),
      }),
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ source, language, format }) => {
      // DOT is served by Kroki's graphviz renderer; @startdot blocks go through PlantUML.
      const lang = /^\s*@start/.test(source) ? "plantuml" : language ?? (DOT.test(source) ? "graphviz" : detect(source));
      let fmt = SVG_ONLY.has(lang) ? "svg" : format;
      // The editor opens raw DOT through PlantUML's @startdot wrapper.
      const editable = lang === "graphviz" ? `@startdot\n${source.trim()}\n@enddot` : source;
      try {
        let bytes: Buffer;
        try {
          bytes = await render(source, lang, fmt, opts);
        } catch (e) {
          // Kroki's PNG renderer (Mermaid especially) is unreliable; fall back to SVG, which also reports real syntax errors.
          if (fmt !== "png" || lang === "plantuml") throw e;
          bytes = await render(source, lang, (fmt = "svg"), opts);
        }
        const text = { type: "text" as const, text: `Rendered ${lang} diagram.\nEdit in UML Studio: ${editLink(editable)}\nImage URL: ${imageUrl(source, lang, fmt, opts)}` };
        // PNG is shown inline; SVG markup only when explicitly asked for (D2/BPMN are SVG-only, so they get the URL).
        if (fmt === "png") return { content: [text, { type: "image" as const, data: bytes.toString("base64"), mimeType: "image/png" }] };
        return { content: format === "svg" ? [text, { type: "text" as const, text: bytes.toString("utf8") }] : [text] };
      } catch (e) {
        return { isError: true, content: [{ type: "text", text: `Render failed (${lang}): ${(e as Error).message}\nFix the source and try again.` }] };
      }
    },
  );

  s.registerTool(
    "get_diagram_examples",
    {
      title: "Get diagram examples",
      description: "Working example diagrams and syntax snippets for a language (sequence, class, ER, flowchart, C4, AWS/Azure/GCP/Kubernetes architecture, BPMN and more). Use before writing a diagram in an unfamiliar syntax.",
      inputSchema: z.object({ language: z.enum(LANGS) }),
      annotations: { readOnlyHint: true },
    },
    async ({ language }) => {
      const kind = (src: string) => (DOT.test(src) || /@startdot/.test(src) ? "graphviz" : detect(src));
      const examples = EXAMPLES.filter((e) => kind(e.source) === language).map((e) => `## ${e.name}\n\`\`\`\n${e.source.trim()}\n\`\`\``);
      const snippets = (SNIPPETS[language as keyof typeof SNIPPETS] ?? []).map(([label, code]) => `- ${label}:\n\`\`\`\n${code}\`\`\``);
      return { content: [{ type: "text", text: [`# ${language} examples`, ...examples, snippets.length ? `# Snippets\n${snippets.join("\n")}` : ""].join("\n\n") }] };
    },
  );

  return s;
}

const handler = createMcpHandler(server);
const serve = (req: Request) => handler.fetch(req);
export { serve as GET, serve as POST, serve as DELETE };
