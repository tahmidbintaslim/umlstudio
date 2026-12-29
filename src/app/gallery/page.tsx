import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { GalleryGrid } from "@/components/gallery-grid";

export const metadata: Metadata = {
  title: "Diagram gallery and templates · UML Studio",
  description: "UML, architecture, ER, flowchart and cloud diagrams to start from. Open any one as an editable copy.",
  alternates: { canonical: "/gallery" },
};

export default function GalleryPage() {
  return (
    <div className="min-h-dvh bg-bg text-fg">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-16">
        <h1 className="text-4xl font-semibold tracking-tight">Diagram gallery</h1>
        <p className="mt-3 max-w-2xl text-lg text-fg/70">Pick a diagram and make it yours. Each one opens as an editable copy, no account needed.</p>
        <GalleryGrid />
      </main>
      <SiteFooter />
    </div>
  );
}
