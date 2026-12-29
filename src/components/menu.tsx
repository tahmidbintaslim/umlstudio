"use client";

import { useEffect, useRef } from "react";
import { ChevronDown } from "lucide-react";

export function IconBtn({ label, onClick, children, className = "grid" }: { label: string; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className={`${className} size-8 shrink-0 place-items-center rounded-md text-fg/70 hover:bg-muted hover:text-fg`}>
      {children}
    </button>
  );
}

// Minimal dropdown on native <details>: keyboard-accessible, closes on item click, outside click and Escape.
export function Menu({ label, ariaLabel, align = "left", children }: {
  label: React.ReactNode; ariaLabel?: string; align?: "left" | "right"; children: React.ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) ref.current.open = false; };
    addEventListener("click", close);
    return () => removeEventListener("click", close);
  }, []);
  return (
    <details ref={ref} className="relative"
      onKeyDown={(e) => { if (e.key === "Escape" && ref.current?.open) { ref.current.open = false; ref.current.querySelector("summary")?.focus(); } }}
      onClick={(e) => { if ((e.target as HTMLElement).closest("[data-item]") && ref.current) ref.current.open = false; }}>
      <summary aria-label={ariaLabel} title={ariaLabel} className="flex h-8 cursor-pointer list-none items-center gap-1 whitespace-nowrap rounded-md px-2 text-sm text-fg/80 hover:bg-muted hover:text-fg [&::-webkit-details-marker]:hidden">
        {label}{typeof label === "string" && <ChevronDown size={14} />}
      </summary>
      <div className={`absolute z-50 mt-1 max-h-80 w-56 overflow-y-auto rounded-lg border border-line bg-bg p-1 shadow-lg ${align === "right" ? "right-0" : "left-0"}`}>
        {children}
      </div>
    </details>
  );
}

export function MenuItem({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" data-item onClick={onClick} className="block w-full rounded-md px-3 py-1.5 text-left text-sm hover:bg-muted">
      {children}
    </button>
  );
}
