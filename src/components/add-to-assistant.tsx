"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { CLIENTS } from "@/lib/clients";
import { BrandIcon } from "./brand-icon";
import { CopyCode } from "./copy-code";

// Pick your assistant, press one button (or copy one line).
export function AddToAssistant() {
  const [id, setId] = useState(CLIENTS[0].id);
  const c = CLIENTS.find((x) => x.id === id)!;
  return (
    <div className="rounded-2xl border border-line bg-bg p-3 sm:p-4">
      <div role="group" aria-label="Your AI assistant" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {CLIENTS.map((x) => (
          <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => setId(x.id)}
            className={`flex h-12 items-center gap-2.5 rounded-lg border px-3 text-sm font-medium ${x.id === id ? "border-accent bg-accent/10" : "border-line hover:bg-muted"}`}>
            <BrandIcon id={x.id} /> {x.name}
          </button>
        ))}
      </div>
      {/* Room for most options, so switching rarely moves the page. */}
      <div className="mt-4 min-h-32 space-y-3 sm:min-h-28" aria-live="polite">
        {c.href && (
          <a href={c.href} {...(c.href.startsWith("https") ? { target: "_blank", rel: "noreferrer" } : {})}
            className="flex h-11 items-center justify-center gap-2 rounded-lg bg-accent px-5 text-sm font-medium text-on-accent hover:bg-accent/90">
            {c.id === "chatgpt" ? "Open ChatGPT plugins" : `Add to ${c.name}`} <ExternalLink size={15} />
          </a>
        )}
        {!c.href && <p className="text-sm text-fg/70">Run this once in your terminal.</p>}
        {c.steps && <p className="text-sm text-fg/70">{c.steps}</p>}
        {c.code && <CopyCode key={c.id} code={c.code} label={`${c.name} setup`} />}
      </div>
    </div>
  );
}
