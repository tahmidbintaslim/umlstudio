import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight, Bot, CloudCog, Download, FolderOpen, Link2, Terminal, Wand2, Workflow,
} from "lucide-react";
import { AddToAssistant } from "@/components/add-to-assistant";
import { AskAi } from "@/components/ask-ai";
import { CompareBrands } from "@/components/compare-brands";
import { PhotoScan, SketchedFlow } from "@/components/home-figures";
import { LegacyHashRedirect } from "@/components/legacy-hash-redirect";
import { LiveSketch } from "@/components/live-sketch";
import { caveat } from "@/components/logo";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { EXAMPLES, templateSlug } from "@/lib/examples";
import { shareHash } from "@/lib/share";

const REPO = "https://github.com/tahmidbintaslim/umlstudio";

// The home page inherits its title and description from the layout; only the canonical URL is its own.
export const metadata = { alternates: { canonical: "/" } };

const FEATURES = [
  { icon: Workflow, title: "25+ diagram types", body: "UML, ER, flowchart, mind map, Gantt and more." },
  { icon: CloudCog, title: "Cloud icons", body: "AWS, Azure, GCP, Kubernetes and C4." },
  { icon: Wand2, title: "Fix with AI", body: "One click repairs a syntax error." },
  { icon: Download, title: "Export", body: "SVG, PNG, ASCII or the source file." },
  { icon: Link2, title: "Share by link", body: "Opens and edits without an account." },
  { icon: FolderOpen, title: "Your library", body: "Kept in your browser. Sign in to sync." },
  { icon: Bot, title: "AI assistants", body: "Works inside Claude, ChatGPT and Cursor." },
  { icon: Terminal, title: "Open source", body: "MIT licensed. Host it yourself." },
];

// Each opens a real template in the editor.
const AUDIENCE = [
  { template: "Class", title: "Students", body: "UML and database coursework" },
  { template: "Sequence", title: "Developers", body: "Flows that live next to your code" },
  { template: "AWS architecture", title: "Teams", body: "Architecture everyone can open" },
].map((a) => ({ ...a, source: EXAMPLES.find((e) => e.name === a.template)!.source }));

const card = "flex flex-col rounded-2xl border border-line bg-bg p-5 sm:p-6";
const figure = "mt-5 flex-1";

export default function Landing() {
  return (
    <div className={`min-h-dvh bg-bg text-fg ${caveat.variable}`}>
      <LegacyHashRedirect />

      <SiteHeader />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="dot-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" aria-hidden />
          <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-12 text-center sm:pt-20">
            <h1 className="mx-auto max-w-4xl text-balance text-4xl font-semibold tracking-tight sm:text-6xl">
              Technical diagrams at the{" "}
              <span className="text-accent">speed of thought</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-pretty text-lg text-fg/70">
              Type it, sketch it, describe it or photograph it. You get a clean diagram you can edit.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/app" className="flex h-11 items-center gap-2 rounded-lg bg-accent px-6 font-medium text-on-accent shadow-lg shadow-accent/25 hover:bg-accent/90">
                Start drawing, it&apos;s free <ArrowRight size={16} />
              </Link>
              <Link href="/app?ai=1" className="flex h-11 items-center gap-2 rounded-lg border border-line bg-bg px-6 font-medium hover:bg-muted">
                <Wand2 size={16} className="text-accent" /> Draw with AI
              </Link>
            </div>
            <p className="mt-4 text-sm text-fg/70">No sign-up. No diagram limit. No watermark.</p>

            <div className="mx-auto mt-10 max-w-5xl sm:mt-14"><LiveSketch /></div>
          </div>
        </section>

        {/* Four ways in */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
          <h2 className="text-center text-3xl font-semibold tracking-tight">Four ways to a diagram</h2>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            <div className={card}>
              <h3 className="text-lg font-semibold">Write code</h3>
              <p className="mt-1 text-sm text-fg/70">PlantUML, Mermaid, D2, Graphviz or BPMN.</p>
              <div className={`${figure} grid grid-cols-2 overflow-hidden rounded-xl border border-line`}>
                <pre className="overflow-hidden bg-muted/60 p-3 font-mono text-xs leading-6 sm:p-4 sm:text-[13px]"><code>{"classDiagram\n  class Animal {\n    +String name\n    +speak() void\n  }\n  Animal <|-- Dog\n  Animal <|-- Cat"}</code></pre>
                <div className="grid place-items-center border-l border-line bg-white p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a static SVG gains nothing from the image optimizer */}
                  <img src="/templates/class-mermaid.svg" alt="The class diagram drawn from that code" width={220} height={180} loading="lazy" className="max-h-44 w-full object-contain" />
                </div>
              </div>
              <Link href="/app" className="mt-4 flex h-11 items-center justify-center gap-2 rounded-lg border border-line text-sm font-medium hover:bg-muted">Write code <ArrowRight size={16} /></Link>
            </div>
            <div className={card}>
              <h3 className="text-lg font-semibold">Sketch it</h3>
              <p className="mt-1 text-sm text-fg/70">A whiteboard that looks like your notebook.</p>
              <div className={`paper on-scroll ${figure} grid place-items-center overflow-hidden rounded-xl p-4 font-hand font-bold`}><SketchedFlow /></div>
              <Link href="/board" className="mt-4 flex h-11 items-center justify-center gap-2 rounded-lg border border-line text-sm font-medium hover:bg-muted">Open the whiteboard <ArrowRight size={16} /></Link>
            </div>
            <div className={card}>
              <h3 className="text-lg font-semibold">Describe it</h3>
              <p className="mt-1 text-sm text-fg/70">One sentence is enough. 3 free tries a day, 25 with an account.</p>
              <div className={`${figure} flex flex-col`}><AskAi /></div>
              <Link href="/app?ai=code" className="mt-4 text-center text-sm text-accent hover:underline">Or start from code or a SQL schema</Link>
            </div>
            <div className={card}>
              <h3 className="text-lg font-semibold">Snap a photo</h3>
              <p className="mt-1 text-sm text-fg/70">AI redraws a whiteboard or paper sketch.</p>
              <div className={`${figure} overflow-hidden rounded-xl border border-line`}><PhotoScan /></div>
              <Link href="/app?ai=1" className="mt-4 flex h-11 items-center justify-center gap-2 rounded-lg border border-line text-sm font-medium hover:bg-muted">Upload a photo <ArrowRight size={16} /></Link>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="border-y border-line bg-muted/40">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
            <h2 className="text-3xl font-semibold tracking-tight">Everything you need, nothing you don&apos;t</h2>
            <div className="mt-8 overflow-hidden rounded-xl border border-line shadow-xl shadow-black/5 sm:rounded-2xl">
              <Image src="/screenshot-dark.png" alt="The UML Studio editor: code on the left, the finished diagram on the right" width={2880} height={1640} sizes="(min-width: 1152px) 1120px, 100vw" className="hidden aspect-[4/3] object-cover object-right sm:aspect-auto dark:block" />
              <Image src="/screenshot-light.png" alt="The UML Studio editor: code on the left, the finished diagram on the right" width={2880} height={1640} sizes="(min-width: 1152px) 1120px, 100vw" className="aspect-[4/3] object-cover object-right sm:aspect-auto dark:hidden" />
            </div>
            <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
              {FEATURES.map(({ icon: Icon, title, body }) => (
                <div key={title}>
                  <Icon size={20} className="text-accent" />
                  <h3 className="mt-2.5 font-semibold">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-fg/70">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Audience */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
          <h2 className="text-3xl font-semibold tracking-tight">Built for people who draw a lot of boxes and arrows</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {AUDIENCE.map(({ template, title, body, source }) => (
              <a key={title} href={`/app#${shareHash(source, template)}`} className="group overflow-hidden rounded-2xl border border-line hover:border-accent/60">
                <span className="grid h-52 place-items-center overflow-hidden border-b border-line bg-white p-5">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a static SVG gains nothing from the image optimizer */}
                  <img src={`/templates/${templateSlug(template)}.svg`} alt={`${template} diagram`} width={300} height={170} loading="lazy" className="h-full max-h-[168px] w-full object-contain transition-transform duration-300 ease-out motion-safe:group-hover:scale-105" />
                </span>
                <span className="flex items-center justify-between gap-3 p-5">
                  <span>
                    <span className="block text-lg font-semibold">{title}</span>
                    <span className="mt-0.5 block text-sm text-fg/70">{body}</span>
                  </span>
                  <ArrowRight size={18} className="shrink-0 text-accent" />
                </span>
              </a>
            ))}
          </div>
          <Link href="/diagrams" className="mt-6 inline-flex h-11 items-center gap-1.5 text-sm font-medium text-accent hover:underline">See every diagram type <ArrowRight size={16} /></Link>
        </section>

        {/* AI assistants */}
        <section className="border-t border-line">
          <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-16 sm:py-20 lg:grid-cols-[5fr_7fr] lg:gap-14">
            <div>
              <h2 className="text-balance text-3xl font-semibold tracking-tight">Use it inside your AI assistant</h2>
              <p className="mt-3 text-fg/70">Add it once, then ask for a diagram in the chat. No account or key.</p>
              <Link href="/developers" className="mt-4 inline-flex h-11 items-center gap-1.5 text-sm font-medium text-accent hover:underline">Terminal and self-hosting <ArrowRight size={16} /></Link>
            </div>
            <AddToAssistant />
          </div>
        </section>

        {/* Compare */}
        <section id="compare" className="scroll-mt-16 border-y border-line bg-muted/40">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:py-20">
            <h2 className="mb-8 text-center text-3xl font-semibold tracking-tight">How it compares</h2>
            <CompareBrands />
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-6xl px-4 py-24 text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Your next diagram is one sentence away</h2>
          <p className="mx-auto mt-3 max-w-xl text-fg/70">Free and open source.</p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/app" className="flex h-11 items-center gap-2 rounded-lg bg-accent px-6 font-medium text-on-accent hover:bg-accent/90">
              Open the editor <ArrowRight size={16} />
            </Link>
            <a href={REPO} className="flex h-11 items-center gap-2 rounded-lg border border-line px-6 font-medium hover:bg-muted">Star on GitHub</a>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
