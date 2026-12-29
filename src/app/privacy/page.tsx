import type { Metadata } from "next";
import { ClarityChoice } from "@/components/clarity";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: "Privacy · UML Studio",
  description: "What UML Studio stores, which services it uses, and how to remove your data.",
};

// Plain-language disclosure; keep it in step with the code (lib/sentry.ts, components/clarity.tsx, api/track, api/ai, lib/plantuml.ts, lib/kroki.ts).
const DELETE_EMAIL = "tahmidbintaslimrafi@gmail.com";

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "Drafts and rendering",
    body: [
      "Diagrams you have not saved to an account live in your browser's local storage, not on our server.",
      "To draw a diagram, its source is sent to a rendering server: PlantUML diagrams to plantuml.com, Graphviz, D2 and BPMN to kroki.io. Mermaid diagrams render in your browser and are not sent anywhere.",
      "Share links carry the diagram source in the part of the URL after #, which browsers do not send to our server.",
    ],
  },
  {
    title: "With an account",
    body: [
      "Sign-in is handled by Clerk, which stores your email address and name.",
      "Diagrams you save (title and source) are stored in our database under your account.",
    ],
  },
  {
    title: "AI features",
    body: [
      "When you use an AI action, the text, image or SQL you give it is sent to the AI provider (Google Gemini, or an OpenAI model through Vercel AI Gateway) to produce the diagram. Gemini's free tier may use it to improve Google's products, so leave secrets out. We record only that an AI action ran, not its content.",
      "Without an account you get a few AI tries a day. To count them we store a one-way code made from your IP address and the date. It changes every day, and your IP address is never stored.",
    ],
  },
  {
    title: "Analytics and error reports",
    body: [
      "Page views are counted on our own server without cookies. We store the page, referring site, country, device type (mobile or desktop) and a visitor code. The code is a one-way hash of your IP address, browser and the date, so it changes every day and visits on different days cannot be linked. Your IP address is never stored.",
      "The site asks whether we may use Microsoft Clarity. If you choose Allow, Clarity records how pages are used (clicks, scrolling, page replays) so we can improve the design. All page text, including your diagrams and anything you type, is masked before it leaves your browser. Clarity sets cookies to group your visits, and Microsoft processes the data under its own privacy statement at privacy.microsoft.com. If you choose No thanks, or don't answer, Clarity never loads.",
      "When something breaks, Sentry receives the error and the page address without anything after ? or #. It does not receive cookies, request headers or bodies, AI prompts, diagram source or account details.",
    ],
  },
  {
    title: "Your choices",
    body: [
      "Use the editor without an account and nothing about you is stored on our side beyond the page-view and AI counts described above.",
      `To delete your account and saved diagrams, email ${DELETE_EMAIL} from the address you signed in with.`,
    ],
  },
];

export default function Privacy() {
  return (
    <div className="flex min-h-dvh flex-col bg-bg text-fg">
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">Privacy</h1>
        <p className="mt-3 text-fg/70">UML Studio is free and open source. This page says what it collects and why.</p>
        {SECTIONS.map((s) => (
          <section key={s.title} className="mt-10">
            <h2 className="text-lg font-semibold">{s.title}</h2>
            {s.body.map((p) => <p key={p} className="mt-2 text-fg/80">{p}</p>)}
            {s.title === "Analytics and error reports" && <ClarityChoice />}
          </section>
        ))}
      </main>
      <SiteFooter />
    </div>
  );
}
