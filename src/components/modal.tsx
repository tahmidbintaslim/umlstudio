"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

// Centered dialog on native <dialog>: focus trap, Escape and backdrop come from the browser.
export function Modal({ title, onClose, className = "", children }: { title: string; onClose: () => void; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className={`pop m-auto max-h-[min(46rem,calc(100dvh-2rem))] w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-line bg-bg p-0 text-fg shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm ${className}`}>
      <div className="flex max-h-[inherit] flex-col">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-5">
          <h2 className="font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded p-1 text-fg/60 hover:bg-muted hover:text-fg"><X size={16} /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
