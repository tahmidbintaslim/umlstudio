"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { ASK_KEY } from "@/lib/ask";

// One sentence on the home page, carried to the editor's AI panel. It travels in sessionStorage, never in the address.
export function AskAi() {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  return (
    <form action="/app" className="flex flex-1 flex-col" onSubmit={(e) => {
      e.preventDefault();
      try { sessionStorage.setItem(ASK_KEY, prompt); } catch {} // storage blocked: the panel opens empty
      router.push("/app?ai=1");
    }}>
      <input type="hidden" name="ai" value="1" />
      <label htmlFor="ask-ai" className="sr-only">Describe your diagram</label>
      <textarea id="ask-ai" value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} maxLength={2000}
        placeholder="ER diagram for a food delivery app"
        className="w-full flex-1 resize-none rounded-xl border border-line bg-bg p-3 text-base placeholder:text-fg/60 focus-visible:outline-2 focus-visible:outline-accent" />
      <button type="submit" className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent text-sm font-medium text-on-accent hover:bg-accent/90">
        <Sparkles size={16} /> Draw it
      </button>
    </form>
  );
}
