# UML Studio handover

Everything you need to run, ship and change UML Studio.

## What it is

UML Studio is a free, open-source diagram studio. It does PlantUML, Mermaid, Graphviz, D2 and BPMN with live preview. It also has a hand-drawn whiteboard and AI that turns text, photos or SQL into diagrams.

| What | Where |
|---|---|
| Live site | https://umlstudio.tahmid.space |
| Repo | https://github.com/tahmidbintaslim/umlstudio |
| npm CLI | https://www.npmjs.com/package/umlstudio (`npx umlstudio`) |
| Hosted MCP server | https://umlstudio.tahmid.space/mcp (streamable HTTP) |
| Claude plugin | `.claude-plugin/marketplace.json` → `integrations/claude-plugin` |
| Docs for AI agents | https://umlstudio.tahmid.space/llms.txt |
| Launch kit | [`docs/launch.md`](launch.md) |
| Design system | [`docs/DESIGN-SYSTEM.md`](DESIGN-SYSTEM.md) and the [Figma file](https://www.figma.com/design/gWU1ByGk3eOTcEAAP8tzHv) |
| Product Hunt draft | https://www.producthunt.com/posts/uml-studio/edit (not scheduled) |

## Services (all free tier)

| Service | Used for | Notes |
|---|---|---|
| Vercel (Hobby) | Hosting, preview deploys, AI Gateway fallback | Production deploys from `main`. The `X-Commit` response header shows the live commit. |
| Clerk | Sign-in | Check that production uses a Clerk **production** instance before launch (see the checklist). |
| Neon Postgres | Saved diagrams, gallery, analytics | Run `schema.sql` once on a new database. |
| Google Gemini | AI (first choice) | Free tier, which may train on prompts. Optional Cloudflare AI Gateway in front of it. |
| Sentry | Error monitoring | Errors only. No cookies, headers, prompts or diagram source. |
| plantuml.com, mermaid.ink, kroki.io | Rendering | Public servers. You can point them at your own servers with env vars. |

Variable names are listed in [`.env.example`](../.env.example). Secrets live only in Vercel and your local `.env.local`.

## Repo map

```
src/app/            pages (landing, /app editor, /board, /diagrams, /gallery, /admin, /privacy) and API routes
src/app/api/        ai, diagrams, gallery, track, admin, stars (cached GitHub star count)
src/app/mcp/        hosted MCP server (render/encode tools for AI assistants)
src/components/     editor-app, ai-panel, whiteboard, site-chrome, mobile-nav, logo-mark, ...
src/lib/            language detection, PlantUML/Kroki/Mermaid encoding, templates, snippets
cli/                the `umlstudio` npm package
integrations/       Claude plugin and skill
e2e/                Playwright tests (smoke, visual, account)
docs/               this handover, design system, launch kit, demo GIF
```

## Day to day

```bash
npm ci
cp .env.example .env.local   # add Clerk keys; the rest is optional
npm run dev                  # http://localhost:3000
npm test                     # unit tests + CLI tests
npm run lint && npx tsc --noEmit
npm run build
BASE_URL=https://umlstudio.tahmid.space npm run test:e2e   # e2e against production
```

Ship a change: open a PR. CI runs the build and tests, and Vercel builds a preview. Squash-merge to `main` to deploy.

Publish the CLI: bump `cli/package.json`, then run `npm publish` from `cli/`.

## QA status (December 2026)

Fixed:
- Phones (390px) scrolled sideways on the diagram detail pages and in the editor. The editor header now hides secondary controls on small screens.
- The "Star on GitHub" button hit GitHub's per-visitor rate limit (403s). It now reads `/api/stars`, which is cached on the CDN.

Known and accepted:
- `/app` and `/board` have no `<h1>`. They are full-screen tools.
- An Excalidraw menu button has no accessible name. This comes from the third-party Excalidraw package.
- The community gallery is empty until people publish diagrams, or until it is seeded.

## Before-launch checklist

- [ ] Clerk: production instance on `umlstudio.tahmid.space`, with production keys in Vercel.
- [ ] Seed the gallery with a few good public diagrams.
- [ ] Pick a Product Hunt day. Tue–Thu get the most traffic; avoid the holiday week.
- [ ] Submit the MCP server to directories (MCP Registry, Smithery, PulseMCP, mcp.so). Each needs its own account.
- [ ] Tag a `v1.0.0` GitHub release.
- [ ] Post the launch kit from `docs/launch.md`.
