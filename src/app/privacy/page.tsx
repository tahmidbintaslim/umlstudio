import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: "Privacy · UML Studio",
  description: "What UML Studio stores, which services it uses, and how to remove your data.",
};

// Plain-language disclosure; keep it in step with the code (track route, AI route, Sentry, Clarity).
const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "Without an account",
    body: [
      "Drafts live in your browser's local storage. They never reach our server unless you sign in and save.",
      "Shared links carry the diagram source inside the URL itself.",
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
      "When you use an AI action, the text, image or SQL you give it is sent to the AI provider (Google Gemini, or an OpenAI model through Vercel AI Gateway) to produce the diagram. We record only that an AI action ran, not its content.",
    ],
  },
  {
    title: "Analytics and error reports",
    body: [
      "Page views are counted on our own server without cookies. We store the page, referring site, country, device type and a hash that changes daily, never your IP address.",
      "Microsoft Clarity records how pages are used (clicks, scrolling, session replays) to help us fix the design. It masks text you type. See Microsoft's privacy statement at privacy.microsoft.com.",
      "Sentry receives error reports so we can fix crashes. Cookies, request bodies, AI prompts and diagram source are excluded.",
    ],
  },
  {
    title: "Your choices",
    body: [
      "Use the editor without an account and nothing is stored on our side except anonymous counts.",
      "To delete your account and saved diagrams, open an issue on GitHub or email the maintainer listed there.",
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
          </section>
        ))}
      </main>
      <SiteFooter />
    </div>
  );
}
