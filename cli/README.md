# umlstudio

Render **PlantUML, Mermaid, D2, BPMN, Graphviz and Excalidraw** files to SVG or PNG from the terminal, and get a link to edit each diagram in [UML Studio](https://umlstudio.tahmid.space), the free, open-source diagram editor with AI.

```bash
npx umlstudio docs/*.puml
```

```
✓ docs/login.puml → docs/login.svg
  edit: https://umlstudio.tahmid.space/app#SyfFKj2rKt3CoKnELR1Io4ZDoSa70000
```

No install, no Java, no headless browser, and no dependencies. Needs Node 18+.

## Usage

```bash
umlstudio <files...> [options]

  -f, --format <svg|png>        Output format (default: svg)
  -o, --out <dir>               Output directory (default: next to each input)
  -l, --link                    Only print the "edit in UML Studio" link
      --server <url>            Kroki server for D2/BPMN/Graphviz, and Mermaid when set (default: https://kroki.io; Mermaid uses mermaid.ink)
      --plantuml-server <url>   PlantUML server (default: https://www.plantuml.com/plantuml)
```

Examples:

```bash
npx umlstudio architecture.mmd -f png -o images   # PNG into ./images
cat flow.d2 | npx umlstudio - > flow.svg          # stdin → stdout
npx umlstudio --link design.puml                  # share/edit link only
```

The language is detected from the file extension (`.puml`, `.mmd`, `.d2`, `.bpmn`, `.dot`, `.excalidraw`) or from the content. D2, BPMN and Excalidraw render to SVG only.

**In AI tools:** the same renderer runs as a hosted MCP server, so ChatGPT, Claude, Cursor, VS Code and other assistants can draw diagrams for you: add `https://umlstudio.tahmid.space/mcp` as a remote MCP server ([setup for each tool](https://github.com/tahmidbintaslim/umlstudio#use-it-from-ai-tools-mcp)).

**In CI:** render diagrams on every push and fail the build when one has a syntax error (exit code 1, with the error message and line).

## Privacy

Diagram source is sent to the rendering servers (public [PlantUML](https://plantuml.com), [mermaid.ink](https://mermaid.ink) and [Kroki](https://kroki.io) servers by default). For private diagrams, point `--server` / `--plantuml-server` (or `KROKI_SERVER` / `PLANTUML_SERVER`) at your own instances; with your own Kroki server, Mermaid renders there too. Edit links contain the diagram in the URL fragment, which browsers don't send to servers.

MIT © Tahmid Bin Taslim Rafi

Renderer endpoints must use HTTPS, except explicit loopback HTTP endpoints (`localhost`, `127.0.0.1`, `[::1]`). Redirects are rejected to avoid sending diagram source to an unexpected endpoint. Configure the final renderer URL directly.
