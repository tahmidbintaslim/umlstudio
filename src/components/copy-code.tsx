"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";

export function CopyCode({ code, label }: { code: string; label: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setDone(true);
      setTimeout(() => setDone(false), 1600);
    } catch { toast.error("Could not copy. Select the text instead."); }
  };
  return (
    <div className="flex items-stretch rounded-lg border border-line bg-muted/60">
      <pre tabIndex={0} aria-label={label} className="min-w-0 flex-1 overflow-x-auto px-3 py-3 font-mono text-[13px] leading-5"><code>{code}</code></pre>
      <button type="button" onClick={copy} aria-label={done ? "Copied" : `Copy: ${label}`}
        className="grid w-11 shrink-0 place-items-center border-l border-line text-fg/70 hover:text-fg">
        {done ? <Check size={16} className="text-accent" /> : <Copy size={16} />}
      </button>
    </div>
  );
}
