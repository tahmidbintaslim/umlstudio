"use client";

import { useEffect, useState } from "react";
import { EXAMPLES } from "@/lib/examples";
import { shareHash } from "@/lib/share";
import { DiagramThumb } from "./diagram-thumb";
import { TemplateThumb } from "./template-picker";

type Item = { id: string; title: string; source: string };
type GalleryState =
  | { kind: "loading" }
  | { kind: "unavailable" }
  | { kind: "ready"; items: Item[] };

function isItem(value: unknown): value is Item {
  if (typeof value !== "object" || value === null) return false;
  return (
    "id" in value && typeof value.id === "string" &&
    "title" in value && typeof value.title === "string" &&
    "source" in value && typeof value.source === "string"
  );
}

export function GalleryGrid() {
  const [state, setState] = useState<GalleryState>({ kind: "loading" });
  useEffect(() => {
    let current = true;
    async function load() {
      try {
        const response = await fetch("/api/gallery");
        if (!response.ok) throw new Error("Could not load gallery");
        const items: unknown = await response.json();
        if (!Array.isArray(items) || !items.every(isItem)) throw new Error("Invalid gallery response");
        if (current) setState({ kind: "ready", items });
      } catch {
        if (current) setState({ kind: "unavailable" });
      }
    }
    void load();
    return () => { current = false; };
  }, []);

  const items = state.kind === "ready" ? state.items : [];
  return (
    <>
      {state.kind === "unavailable" && <p role="status" className="mt-8 text-fg/70">Couldn’t load community diagrams right now. The templates below still work.</p>}
      {items.length > 0 && (
        <section aria-labelledby="community" className="mt-12">
          <h2 id="community" className="text-xl font-semibold tracking-tight">From the community</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((d) => (
              <li key={d.id}>
                <Card title={d.title} source={d.source}><span className="block h-48 bg-white p-3"><DiagramThumb source={d.source} alt="" /></span></Card>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="templates" className="mt-12">
        <h2 id="templates" className="text-xl font-semibold tracking-tight">Templates by UML Studio</h2>
        <ul className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {EXAMPLES.map((ex) => (
            <li key={ex.name}>
              <Card title={ex.name} source={ex.source}><TemplateThumb name={ex.name} className="h-36 p-3" /></Card>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

// Opens a copy in the editor; the share-link format carries the whole source.
function Card({ title, source, children }: { title: string; source: string; children: React.ReactNode }) {
  return (
    <a href={`/app#${shareHash(source, title)}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line transition-colors hover:border-accent">
      {children}
      <span className="border-t border-line px-4 py-3 text-sm font-medium group-hover:text-accent">{title}</span>
    </a>
  );
}
