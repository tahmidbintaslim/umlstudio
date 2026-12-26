<div align="center">

# UML Studio

**Diagrams for ChatGPT and Claude users, through a hosted MCP server, editable afterwards.**
Ask ChatGPT, Claude or Claude Code for a diagram, then open it in UML Studio to edit. Free and open source, with PlantUML, Mermaid, Graphviz, D2 and BPMN, live preview, a hand-drawn whiteboard and built-in AI.

**[▶ Try it live](https://umlstudio.tahmid.space)** · [Diagram types](https://umlstudio.tahmid.space/diagrams) · [Whiteboard](https://umlstudio.tahmid.space/board) · [Gallery](https://umlstudio.tahmid.space/gallery)

[![CI](https://github.com/tahmidbintaslim/umlstudio/actions/workflows/ci.yml/badge.svg)](https://github.com/tahmidbintaslim/umlstudio/actions/workflows/ci.yml)
[![E2E](https://github.com/tahmidbintaslim/umlstudio/actions/workflows/e2e.yml/badge.svg)](https://github.com/tahmidbintaslim/umlstudio/actions/workflows/e2e.yml)
[![MIT License](https://img.shields.io/badge/license-MIT-6366f1.svg)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)
[![GitHub stars](https://img.shields.io/github/stars/tahmidbintaslim/umlstudio?style=social)](https://github.com/tahmidbintaslim/umlstudio)

<img alt="UML Studio demo: typing a PlantUML class diagram with live preview, switching to a sketchy theme, inserting a snippet, clicking a label to find it in the code, then a hand-drawn Mermaid flowchart turned into editable whiteboard shapes" src="docs/demo.gif" width="900">

</div>

## Why UML Studio?

Your AI assistant can draw the diagram; UML Studio is where you fix it. The hosted MCP server (`/mcp`, no sign-in or API key) renders what ChatGPT or Claude writes and returns an **Edit in UML Studio** link, so the result opens in the editor instead of staying a picture. Setup is [below](#use-it-from-ai-tools-mcp).

Students and developers bounce between PlantText, Mermaid Live, draw.io, Excalidraw and Miro, and the free plans often stop at 3 documents.
UML Studio puts diagrams-as-code, a whiteboard and AI in one place: **free, no document limits, no watermark, open source.**

### Write
- **Five languages, one editor:** PlantUML, Mermaid, Graphviz, D2 and BPMN, detected automatically, with live preview and 26 templates.
- **Cloud architecture:** official AWS, Azure, GCP and Kubernetes icons, plus C4 models.
- **Built-in cheat sheet:** snippets for messages, relations, multiplicities, notes and more, inserted at the cursor.
- **Click the diagram to edit the code:** click a label to jump to it; double-click to rename it everywhere.
- **Errors you can act on:** the failing line is highlighted, and **Fix with AI** repairs it.
- **Looks good by default:** one-click themes (including a hand-drawn look), a layout-direction switch, and the ELK layout engine for big Mermaid graphs.

### Draw
- **Hand-drawn whiteboard** ([Excalidraw](https://github.com/excalidraw/excalidraw)) for brainstorming and system design.
- **Code ⇄ canvas:** turn any diagram into editable shapes, and turn a sketch back into code.

### Ask AI
- **Text, photo, SQL, OpenAPI or source code → diagram.** Snap the lecture whiteboard or paste a schema.
- **Edit by instruction** ("add a Redis cache between the API and the database").
- **Review my diagram:** teacher-style feedback on UML notation (composition vs aggregation, multiplicities, keys), then one click to apply it.

### Share and export
- **Share links** hold the whole diagram in the URL; nothing is stored unless you save.
- **Exports:** SVG, PNG at 2× or 4×, transparent PNG, ASCII art, source files, or copy the image to the clipboard.
- **Embeds:** Markdown/HTML image links for READMEs, Notion and docs that re-render from the code.
- **Cloud library and community gallery:** sign in (GitHub, Google or email) to save diagrams and publish them as templates.
- **Command line:** `npx umlstudio docs/*.puml` renders files to SVG/PNG in CI ([`cli/`](cli/README.md)).

### Use it from AI tools (MCP)
UML Studio runs a free, public **MCP server** at `https://umlstudio.tahmid.space/mcp` (no sign-in, no API key). AI assistants write the diagram code, render it, fix any syntax errors, and give you the image plus an **Edit in UML Studio** link.

| Tool | How to add it |
|---|---|
| **Claude** (claude.ai, Desktop) | Settings → Connectors → Add custom connector → URL `https://umlstudio.tahmid.space/mcp` |
| **Claude Code** | `/plugin marketplace add tahmidbintaslim/umlstudio` then `/plugin install umlstudio@umlstudio` (MCP server + diagram skill), or `claude mcp add --transport http umlstudio https://umlstudio.tahmid.space/mcp` |
| **ChatGPT** | Settings → Apps & Connectors → Advanced → Developer mode, then Create → URL `https://umlstudio.tahmid.space/mcp`, authentication: none |
| **Cursor** | Settings → MCP → Add: `{ "mcpServers": { "umlstudio": { "url": "https://umlstudio.tahmid.space/mcp" } } }` |
| **VS Code (Copilot)** | `code --add-mcp '{"name":"umlstudio","type":"http","url":"https://umlstudio.tahmid.space/mcp"}'` |
| **Codex CLI** | `codex mcp add umlstudio --url https://umlstudio.tahmid.space/mcp` |
| **Gemini CLI, Windsurf, others** | Add a remote (streamable HTTP) MCP server with the URL above |

Tools: `render_diagram` (PlantUML, Mermaid, Graphviz, D2, BPMN → image, image URL and edit link; errors come back with the line to fix) and `get_diagram_examples` (working templates and syntax snippets per language). Try: *"Draw the architecture of this repo as a C4 diagram with UML Studio."*

The agent skill for other agents lives in [`integrations/claude-plugin/skills/umlstudio/SKILL.md`](integrations/claude-plugin/skills/umlstudio/SKILL.md).

## Quick start

Requires Node 22+.

```bash
git clone https://github.com/tahmidbintaslim/umlstudio.git
cd umlstudio
npm install
cp .env.example .env.local   # add your Clerk keys
npm run dev
```

Open http://localhost:3000. Only the Clerk keys are required; everything else is optional.

### Environment variables

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY` | yes | From the [Clerk dashboard](https://dashboard.clerk.com) |
| `GEMINI_API_KEY` | for AI | Free key from [Google AI Studio](https://aistudio.google.com). AI uses Gemini first, then the AI Gateway as fallback. |
| `GEMINI_MODEL` | no | Gemini model (default `gemini-3.5-flash-lite`) |
| `AI_GATEWAY_API_KEY` | local only | Fallback AI via [Vercel AI Gateway](https://vercel.com/ai-gateway). On Vercel it authenticates automatically. |
| `AI_MODEL` | no | Gateway model id (default `openai/gpt-5-mini`, free tier) |
| `DATABASE_URL` | no | Postgres for cloud save, gallery and analytics. Run [`schema.sql`](schema.sql) once. Without it, the editor, drafts and share links still work. |
| `ANALYTICS_SALT` | no | Any random string; salts the cookieless visitor hash |
| `NEXT_PUBLIC_PLANTUML_SERVER` | no | Your own PlantUML server (default: public plantuml.com) |
| `NEXT_PUBLIC_KROKI_SERVER` | no | Your own Kroki server for D2/BPMN (default: public kroki.io) |
| `NEXT_PUBLIC_SENTRY_DSN` | no | Sentry DSN for error monitoring (off when empty) |
| `NEXT_PUBLIC_GITHUB_REPO` | no | `owner/repo` for the star button |

### Self-host the renderers (optional)

```bash
docker run -d -p 8080:8080 plantuml/plantuml-server:jetty   # NEXT_PUBLIC_PLANTUML_SERVER=http://localhost:8080
docker run -d -p 8000:8000 yuzutech/kroki                   # NEXT_PUBLIC_KROKI_SERVER=http://localhost:8000
```

### Analytics and the admin dashboard

Analytics are free and first-party: page views go to your own Postgres with a daily-rotating, cookieless visitor hash. No third-party script, no cookies, no IPs stored.

`/admin` shows visitors, page views, top pages, referrers, countries, sign-ups, saved diagrams, AI usage and the gallery review queue. To get access:
1. In Clerk → **Sessions → Customize session token**, add `{"metadata": "{{user.public_metadata}}"}`.
2. In Clerk → **Users**, open your user and set public metadata to `{"role": "admin"}`.

## Privacy

- Diagrams you don't save stay in your browser (local draft and share-link URL fragment).
- Rendering sends diagram source to the PlantUML/Kroki servers (public ones by default; self-host them for private work). Mermaid renders in your browser.
- The MCP server and CLI render Mermaid with [mermaid.ink](https://mermaid.ink) unless you point them at your own Kroki server. The MCP server stores nothing.
- AI requests go to Google Gemini's free tier, which may use them to improve Google's products. Don't put secrets in prompts.
- When `NEXT_PUBLIC_SENTRY_DSN` is set, errors go to Sentry: errors only, without cookies, headers, request bodies, AI prompts or diagram source. Forks send nothing by default.

## Project structure

```
src/app/            pages (landing, /app editor, /board, /diagrams, /gallery, /admin), API routes and the /mcp server
src/components/     editor, whiteboard, AI panel, gallery, admin dashboard
src/lib/            language detection, renderers, themes/layout, snippets, templates
cli/                the `umlstudio` command-line renderer (published to npm)
integrations/       Claude Code plugin: MCP server config and the diagram skill
e2e/                Playwright end-to-end and visual tests
schema.sql          Postgres tables
```

## Testing

```bash
npm test                      # unit tests: language detection, styling, SEO pages, CLI
npm run build && npm start    # then, in another terminal:
npx playwright test           # E2E + visual tests against http://localhost:3000
BASE_URL=https://umlstudio.tahmid.space npx playwright test   # or against a deploy
```

- `e2e/public.spec.ts`: pages, every template, whiteboard, access control, security headers
- `e2e/editor.spec.ts`: themes, layout, error markers, snippets, click-to-code, exports
- `e2e/account.spec.ts`: sign-in, save, publish, AI review, delete. It signs in with a Clerk development test user (`+clerk_test` email, code `424242`), so it needs no secrets but does need a dev Clerk instance and a database.
- `e2e/visual.spec.ts`: screenshot comparisons with `e2e/__screenshots__`. Baselines come from CI's Playwright container; after an intended UI change, run `npx playwright test visual --update-snapshots` or copy `*-actual.png` from the failed run's artifact.

CI runs lint, `npm audit`, type checks, unit tests and a production build on every push, then the full browser suite against production once the push is live.

## Roadmap

Ideas and votes welcome in [issues](https://github.com/tahmidbintaslim/umlstudio/issues); [good first issues](https://github.com/tahmidbintaslim/umlstudio/labels/good%20first%20issue) are a great place to start.

- [x] PlantUML, Mermaid, Graphviz, D2 and BPMN with live preview
- [x] AI: text, image, SQL, OpenAPI or code → diagram; edit, fix and review
- [x] Whiteboard with code ⇄ canvas conversion
- [x] Themes, layout switch, ELK, snippets, click-to-code
- [x] Cloud save, share links, exports, embeds, community gallery
- [x] Command-line renderer
- [x] CLI published to npm ([`umlstudio`](https://www.npmjs.com/package/umlstudio))
- [x] Hosted MCP server and Claude plugin/skill for AI assistants
- [ ] Explain-this-diagram
- [ ] Real-time collaboration and comments
- [ ] VS Code extension

## Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Ftahmidbintaslim%2Fumlstudio&env=NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,CLERK_SECRET_KEY&envDescription=Clerk%20keys%20from%20dashboard.clerk.com)

Or any Node host: import the repo, add the environment variables, done.

## Tech stack

[Next.js 16](https://nextjs.org) · [React 19](https://react.dev) · [Tailwind CSS 4](https://tailwindcss.com) · [Clerk](https://clerk.com) · [AI SDK](https://ai-sdk.dev) with [Gemini](https://ai.google.dev) and [Vercel AI Gateway](https://vercel.com/ai-gateway) · [CodeMirror 6](https://codemirror.net) · [Mermaid](https://mermaid.js.org) · [PlantUML](https://plantuml.com) · [Kroki](https://kroki.io) · [Excalidraw](https://github.com/excalidraw/excalidraw) · [Postgres](https://neon.tech) via [postgres.js](https://github.com/porsager/postgres) · [Sentry](https://sentry.io) · [Playwright](https://playwright.dev)

## Handover and design

- [Handover](docs/HANDOVER.md): services, commands, QA status and launch checklist
- [Design system](docs/DESIGN-SYSTEM.md): colors, type, components and logo

## Contributing

Contributions are very welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Support the project

If UML Studio saves you time, please **⭐ star the repo**. It helps other students and developers find it.

## License

[MIT](LICENSE) © Tahmid Bin Taslim Rafi
