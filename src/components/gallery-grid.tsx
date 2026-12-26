"use client";

import { useEffect, useState } from "react";
import { encodeUml } from "@/lib/plantuml";
import { DiagramThumb } from "./diagram-thumb";

type Item = { id: string; title: string; source: string };
type GalleryState =
  | { kind: "loading" }
  | { kind: "unavailable" }
  | { kind: "ready"; items: Item[] };

const SAMPLE_SOURCE = `sequenceDiagram
  actor Reader
  participant App
  Reader->>App: Open dashboard
  App-->>Reader: Show recent activity`;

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

  if (state.kind === "loading") return <p className="mt-10 text-fg/60">Loading…</p>;
  if (state.kind === "unavailable" || state.items.length === 0) {
    return (
      <div className="mt-10">
        <p role="status" className="text-fg/70">
          {state.kind === "unavailable" ? "Couldn’t load community diagrams right now." : "No community diagrams have been published yet."}
        </p>
        <section aria-labelledby="gallery-starter" className="mt-6 max-w-lg rounded-2xl border border-line p-5">
          <h2 id="gallery-starter" className="font-semibold">Built-in example</h2>
          <p className="mt-2 text-sm text-fg/70">Edit a Mermaid sequence diagram in your browser. No sign-in or AI needed.</p>
          <a href={`/app#${encodeUml(SAMPLE_SOURCE)}`} className="mt-3 inline-block font-medium text-accent underline underline-offset-4">
            Open the sequence diagram example
          </a>
        </section>
      </div>
    );
  }
  return (
    <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {state.items.map((d) => (
        <li key={d.id}>
          {/* Opens a copy in the editor; the share-link format carries the whole source. */}
          <a href={`/app#${encodeUml(d.source)}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line hover:border-accent/50">
            <div className="h-48 bg-white p-3"><DiagramThumb source={d.source} alt={d.title} /></div>
            <span className="border-t border-line px-4 py-3 text-sm font-medium group-hover:text-accent">{d.title}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
