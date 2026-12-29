"use client";

import { useEffect, useState } from "react";
import { SignInButton } from "@clerk/nextjs";
import { toast } from "sonner";
import { Check, Loader2, PenTool, Trash2, X } from "lucide-react";
import { listDocs, putDoc, removeDoc, type Doc, type StoredDoc } from "@/lib/docs";
import { detectKind } from "@/lib/lang";

type Saved = { id: string; title: string; source: string; updated_at: string; status?: "pending" | "approved" | null };

// Everything the visitor has: diagrams kept in this browser, and those saved to their account.
export function Library({ signedIn, activeId, activeCloudId, onOpen, onClose, onDeleted }: {
  signedIn: boolean; activeId?: string; activeCloudId?: string | null;
  onOpen: (d: Omit<Doc, "id"> & { id?: string }) => void; onClose: () => void; onDeleted?: (cloudId: string) => void;
}) {
  const [local, setLocal] = useState<StoredDoc[]>(listDocs);
  const [items, setItems] = useState<Saved[] | null | "failed">(null);

  useEffect(() => {
    if (!signedIn) return;
    fetch("/api/diagrams")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setItems)
      .catch(() => setItems("failed"));
  }, [signedIn]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onClose]);

  const removeLocal = (d: StoredDoc) => {
    removeDoc(d.id);
    setLocal(listDocs());
    toast(`Deleted “${d.title}”`, { action: { label: "Undo", onClick: () => { putDoc(d); setLocal(listDocs()); } } });
  };

  const remove = async (d: Saved) => {
    if (!confirm(`Delete "${d.title}" from your account?`)) return;
    const res = await fetch(`/api/diagrams/${d.id}`, { method: "DELETE" }).catch(() => null);
    if (!res?.ok) return toast.error("Delete failed");
    setItems((xs) => (Array.isArray(xs) ? xs.filter((x) => x.id !== d.id) : xs));
    onDeleted?.(d.id);
  };

  const togglePublish = async (d: Saved) => {
    const publish = !d.status;
    const res = await fetch(`/api/diagrams/${d.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ publish }) }).catch(() => null);
    if (!res?.ok) return toast.error("Could not update");
    const { status } = await res.json();
    setItems((xs) => (Array.isArray(xs) ? xs.map((x) => (x.id === d.id ? { ...x, status } : x)) : xs));
    toast.success(publish ? "Submitted to the gallery" : "Removed from the gallery", publish ? { description: "It appears once reviewed." } : undefined);
  };

  const reveal = "opacity-0 focus:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100";
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <aside role="dialog" aria-modal="true" aria-label="My diagrams" className="flex h-full w-full max-w-sm flex-col border-l border-line bg-bg shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4">
          <h2 className="font-semibold">My diagrams</h2>
          <button type="button" autoFocus onClick={onClose} aria-label="Close" className="rounded p-1 text-fg/60 hover:bg-muted hover:text-fg"><X size={16} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          <section aria-label="In this browser">
            <h3 className="px-3 pb-1 pt-3 text-sm font-medium text-fg/70">In this browser</h3>
            {local.length === 0 && <p className="px-3 py-2 text-sm text-fg/60">Diagrams you edit are kept here automatically.</p>}
            <ul>
              {local.map((d) => (
                <li key={d.id} className="group flex items-center gap-2 rounded-lg hover:bg-muted">
                  <OpenButton title={d.title} when={d.updated} active={d.id === activeId} onClick={() => onOpen(d)} />
                  <button type="button" onClick={() => removeLocal(d)} aria-label={`Delete ${d.title}`} className={`mr-2 rounded p-1.5 text-fg/50 hover:text-red-500 ${reveal}`}><Trash2 size={14} /></button>
                </li>
              ))}
            </ul>
          </section>
          <section aria-label="In your account" className="mt-4">
            <h3 className="px-3 pb-1 pt-3 text-sm font-medium text-fg/70">In your account</h3>
            {!signedIn && (
              <div className="px-3 py-2 text-sm text-fg/60">
                <p>Sign in to save diagrams and open them on any device.</p>
                <SignInButton mode="modal"><button type="button" className="mt-3 h-8 rounded-md border border-line px-3 text-sm text-fg hover:bg-muted">Sign in</button></SignInButton>
              </div>
            )}
            {signedIn && items === null && <p className="p-3"><Loader2 className="animate-spin text-fg/60" size={16} aria-label="Loading" /></p>}
            {items === "failed" && <p role="alert" className="px-3 py-2 text-sm text-fg/60">Could not load your saved diagrams. Close this and try again.</p>}
            {Array.isArray(items) && items.length === 0 && <p className="px-3 py-2 text-sm text-fg/60">Nothing saved yet. Press Save to add the open diagram.</p>}
            <ul>
              {Array.isArray(items) && items.map((d) => {
                const board = detectKind(d.source) === "excalidraw";
                return (
                  <li key={d.id} className="group flex items-center gap-2 rounded-lg hover:bg-muted">
                    <OpenButton title={d.title} when={d.updated_at} active={d.id === activeCloudId} board={board} onClick={() => onOpen({ title: d.title, source: d.source, cloudId: d.id })} />
                    {!board && (
                      <button type="button" onClick={() => togglePublish(d)} title={d.status ? "Click to withdraw from the gallery" : "Share in the community gallery"}
                        className={`rounded px-1.5 py-0.5 text-xs ${d.status ? "bg-accent/10 text-accent" : `text-fg/60 hover:text-fg ${reveal}`}`}>
                        {d.status === "approved" ? "Public" : d.status === "pending" ? "In review" : "Publish"}
                      </button>
                    )}
                    <button type="button" onClick={() => remove(d)} aria-label={`Delete ${d.title}`} className={`mr-2 rounded p-1.5 text-fg/50 hover:text-red-500 ${reveal}`}><Trash2 size={14} /></button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </aside>
    </div>
  );
}

function OpenButton({ title, when, active, board, onClick }: { title: string; when: string | number; active?: boolean; board?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-w-0 flex-1 flex-col items-start px-3 py-2 text-left">
      <span className="flex w-full items-center gap-1.5 text-sm font-medium">
        {active && <Check size={12} className="shrink-0 text-accent" aria-label="Open now" />}
        {board && <PenTool size={12} className="shrink-0 text-fg/50" aria-label="Whiteboard" />}
        <span className="truncate">{title}</span>
      </span>
      <span className="text-xs text-fg/60">{new Date(when).toLocaleString()}</span>
    </button>
  );
}
