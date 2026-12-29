import type { Metadata } from "next";
import { AddToAssistant } from "@/components/add-to-assistant";
import { CopyCode } from "@/components/copy-code";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { MCP_URL } from "@/lib/clients";

const REPO = "https://github.com/tahmidbintaslim/umlstudio";

export const metadata: Metadata = {
  title: "Set up UML Studio for developers: MCP, terminal, self-hosting",
  description: "Add UML Studio to Claude, Claude Code, Codex, Cursor, VS Code or ChatGPT, render diagram files with npx umlstudio, or host it yourself.",
  alternates: { canonical: "/developers" },
};

const TERMINAL = [
  { label: "Draw every PlantUML file as SVG", code: "npx umlstudio docs/*.puml" },
  { label: "Save PNG files in another folder", code: "npx umlstudio -f png -o images docs/*.puml" },
  { label: "Pipe a diagram in and out", code: "cat flow.d2 | npx umlstudio - > flow.svg" },
  { label: "Print a link that opens in the editor", code: "npx umlstudio --link docs/login.puml" },
];

const HOST = [
  { label: "Get the code", code: "git clone https://github.com/tahmidbintaslim/umlstudio.git\ncd umlstudio\nnpm install" },
  { label: "Add your Clerk keys to .env.local", code: "cp .env.example .env.local" },
  { label: "Start it on localhost:3000", code: "npm run dev" },
];

const PRIVATE = [
  { label: "PlantUML server, set NEXT_PUBLIC_PLANTUML_SERVER", code: "docker run -d -p 8080:8080 plantuml/plantuml-server:jetty" },
  { label: "Kroki for D2, Graphviz and BPMN, set NEXT_PUBLIC_KROKI_SERVER", code: "docker run -d -p 8000:8000 yuzutech/kroki" },
];

const Commands = ({ items, numbered = false }: { items: { label: string; code: string }[]; numbered?: boolean }) => (
  <ol className="space-y-5">
    {items.map(({ label, code }, i) => (
      <li key={label}>
        <p className="mb-2 text-sm font-medium">{numbered && `${i + 1}. `}{label}</p>
        <CopyCode code={code} label={label} />
      </li>
    ))}
  </ol>
);

const section = "grid scroll-mt-20 gap-6 border-t border-line py-12 lg:grid-cols-[4fr_8fr] lg:gap-12";

export default function Developers() {
  return (
    <div className="min-h-dvh bg-bg text-fg">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 pt-12 sm:pt-16">
        <h1 className="text-balance text-4xl font-semibold tracking-tight">Set up UML Studio</h1>
        <nav aria-label="On this page" className="mb-10 mt-5 flex flex-wrap gap-2 text-sm font-medium">
          {[["#assistant", "AI assistant"], ["#terminal", "Terminal"], ["#self-host", "Self-host"]].map(([href, label]) => (
            <a key={href} href={href} className="flex h-11 items-center rounded-lg border border-line px-4 hover:bg-muted">{label}</a>
          ))}
        </nav>

        <section id="assistant" className={section}>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">AI assistant</h2>
            <p className="mt-2 text-fg/70">Free, with no account or key. Then ask: “Draw the login flow as a sequence diagram with UML Studio.”</p>
          </div>
          <div className="min-w-0 space-y-4">
            <AddToAssistant />
            <div>
              <p className="mb-2 text-sm font-medium">Any other app that takes a remote MCP server</p>
              <CopyCode code={MCP_URL} label="MCP server address" />
            </div>
          </div>
        </section>

        <section id="terminal" className={section}>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Terminal</h2>
            <p className="mt-2 text-fg/70">Needs Node 18 or newer. Nothing to install first. It works in CI too.</p>
          </div>
          <div className="min-w-0"><Commands items={TERMINAL} /></div>
        </section>

        <section id="self-host" className={section}>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Self-host</h2>
            <p className="mt-2 text-fg/70">Needs Node 22 or newer. Saving and AI need their own keys, listed in the <a href={`${REPO}#readme`} className="text-accent underline underline-offset-2">README</a>.</p>
          </div>
          <div className="min-w-0 space-y-10">
            <Commands items={HOST} numbered />
            <div>
              <h3 className="mb-4 font-semibold">Keep diagrams on your own servers</h3>
              <Commands items={PRIVATE} />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
