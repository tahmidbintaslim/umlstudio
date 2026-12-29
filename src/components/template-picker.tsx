"use client";

import { useState } from "react";
import { FilePlus2, Search, Sparkles } from "lucide-react";
import { BLANKS, EXAMPLES, templateSlug } from "@/lib/examples";
import { detectLang } from "@/lib/lang";
import { Modal } from "./modal";

const isCloud = (src: string) => src.includes("!include <");
const GROUPS: [string, (src: string) => boolean][] = [
  ["UML (PlantUML)", (src) => detectLang(src) === "plantuml" && !isCloud(src)],
  ["Mermaid", (src) => detectLang(src) === "mermaid"],
  ["Cloud and architecture", isCloud],
  ["D2 and BPMN", (src) => ["d2", "bpmn"].includes(detectLang(src))],
  ["Graphviz", (src) => detectLang(src) === "graphviz"],
];

export function TemplatePicker({ onPick, onFromCode, onClose }: {
  onPick: (t: { name: string; source: string }) => void; onFromCode: () => void; onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const groups = GROUPS.map(([label, match]) => ({
    label, items: EXAMPLES.filter((ex) => match(ex.source) && words.every((w) => `${ex.name} ${label}`.toLowerCase().includes(w))),
  })).filter((g) => g.items.length);

  return (
    <Modal title="Start a diagram" onClose={onClose} className="max-w-4xl">
      <div className="flex shrink-0 flex-col gap-3 border-b border-line px-5 py-4">
        <div className="flex flex-wrap items-center gap-2">
          {BLANKS.map((b) => (
            <button key={b.name} type="button" onClick={() => onPick({ name: "Untitled", source: b.source })}
              className="flex h-9 items-center gap-1.5 rounded-md border border-line px-3 text-sm hover:border-accent/50 hover:bg-muted">
              <FilePlus2 size={14} className="text-fg/60" /> Blank {b.name}
            </button>
          ))}
          <button type="button" onClick={onFromCode}
            className="flex h-9 items-center gap-1.5 rounded-md border border-accent/30 bg-accent/10 px-3 text-sm font-medium text-accent hover:bg-accent/20">
            <Sparkles size={14} /> From my code or SQL
          </button>
        </div>
        <label className="flex h-10 items-center gap-2 rounded-lg border border-line px-3 focus-within:ring-2 focus-within:ring-accent/40">
          <Search size={15} className="text-fg/50" />
          <input autoFocus type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search templates, e.g. sequence, AWS, ER" aria-label="Search templates"
            className="min-w-0 flex-1 bg-transparent text-base outline-none sm:text-sm" />
        </label>
      </div>
      <div className="min-h-0 overflow-y-auto px-5 pb-6">
        {groups.map((g) => (
          <section key={g.label}>
            <h3 className="pb-2 pt-5 text-sm font-medium text-fg/70">{g.label}</h3>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {g.items.map((ex) => (
                <li key={ex.name}>
                  <button type="button" onClick={() => onPick(ex)} className="group w-full overflow-hidden rounded-xl border border-line text-left transition-colors hover:border-accent focus-visible:border-accent">
                    <TemplateThumb name={ex.name} className="h-28" />
                    <span className="block truncate border-t border-line px-3 py-2 text-sm">{ex.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!groups.length && <p className="py-10 text-center text-sm text-fg/60">No template matches “{q}”. Start from a blank diagram, or describe it to AI.</p>}
      </div>
    </Modal>
  );
}

// Decorative: the template name next to it is the label.
export function TemplateThumb({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span className={`block overflow-hidden bg-white p-2 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/templates/${templateSlug(name)}.svg`} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain transition-transform duration-200 motion-safe:group-hover:scale-[1.04]" />
    </span>
  );
}
