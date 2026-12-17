---
name: umlstudio
description: Draw diagrams as code and render them with UML Studio. Use when the user asks for a UML, sequence, class, ER/database, flowchart, state, C4, cloud architecture (AWS, Azure, GCP, Kubernetes), mind map, Gantt or BPMN diagram, or wants a diagram of code, a SQL schema or an API.
---

# Diagrams with UML Studio

1. Pick the language:
   - **PlantUML** (`@startuml … @enduml`): UML (sequence, class, use case, activity, state, component), ER, C4, AWS/Azure/GCP/Kubernetes icons, mind maps, Gantt.
   - **Mermaid**: flowcharts, simple sequence/class/ER, git graphs, timelines. Renders natively on GitHub and in many Markdown tools.
   - **Graphviz/DOT**: dependency graphs and other auto-laid-out graphs.
   - **D2** (first line `# d2`): clean architecture diagrams.
   - **BPMN XML** with a diagram (DI) section: business processes.
2. If unsure of the syntax, call the `get_diagram_examples` tool for that language and adapt an example.
3. Call `render_diagram` with the full source. If it returns an error, fix the line it names and render again. Don't show a diagram you haven't rendered successfully.
4. Show the image, then give the **Edit in UML Studio** link so the user can tweak it in the browser (themes, hand-drawn look, whiteboard, PNG/SVG export).
5. To embed the diagram in Markdown (a README, docs or an issue), use the returned image URL: `![Diagram](<image URL>)`. For files in a repository, save the source next to the docs (`.puml`, `.mmd`, `.dot`, `.d2`, `.bpmn`); `npx umlstudio <files>` renders them to SVG/PNG.

Without the MCP tools (no network access to the server), write the source and give the user the editor link: https://umlstudio.tahmid.space/app, or run `npx umlstudio file.puml` when a shell is available.

Keep diagrams focused: one idea per diagram, 5–15 elements, labeled arrows, and real names from the user's system.
