# Contributing

Thanks for helping make UML Studio better! New here? Pick a [good first issue](https://github.com/tahmidbintaslim/umlstudio/labels/good%20first%20issue).

## Setup

1. Fork and clone the repo, then `npm install` (Node 22+).
2. Copy `.env.example` to `.env.local` and add Clerk keys (`npx clerk@latest init` creates free dev keys). Everything else is optional; see the README's environment table.
3. `npm run dev` and open http://localhost:3000.

## Before you open a PR

```bash
npm run lint && npx tsc --noEmit && npm test && npm run build
```

If you changed the UI, also run the browser tests against your build:

```bash
npm start &            # serves the build on :3000
npx playwright test    # E2E + visual; update baselines only for intended changes:
npx playwright test visual --update-snapshots
```

## Guidelines

- Keep PRs small and focused, and describe the *why*.
- Match the existing style: TypeScript, Tailwind, small components, pure helpers in `src/lib` with a unit test.
- UI changes: include a before/after screenshot and check both light and dark mode.
- New templates go in `src/lib/examples.ts`; the E2E suite renders every template, so a broken one fails CI.

## Where things live

- `src/lib/lang.ts`: language detection · `src/lib/style.ts`: themes and layout · `src/lib/snippets.ts`: cheat sheet
- `src/components/editor-app.tsx`: the editor · `src/components/whiteboard.tsx`: the whiteboard
- `src/app/api/ai/route.ts`: AI prompts and model fallback
- `cli/`: the `umlstudio` command-line renderer
