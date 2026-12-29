"use client";

import { useEffect, useRef, useState } from "react";
import { SignInButton } from "@clerk/nextjs";
import { ImagePlus, Loader2, Sparkles, X } from "lucide-react";
import type { Lang } from "@/lib/lang";

export type AiRequest = { mode: "create" | "edit" | "fix" | "review"; lang: Lang; prompt?: string; source?: string; error?: string; image?: string };

// Shared by the panel and the editor's "Fix with AI" button.
export async function askAi(body: AiRequest): Promise<string> {
  const res = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.code) throw new AiError(data.error || "AI request failed", !!data.signIn);
  return data.code;
}

// signIn: the visitor used the free tries that need no account; signing in gives more.
export class AiError extends Error {
  constructor(message: string, readonly signIn = false) { super(message); }
}

const IDEAS = [
  "Class diagram for a library management system",
  "ER diagram for an e-commerce store",
  "Sequence diagram of OAuth login with Google",
  "Microservices architecture with API gateway, auth, orders and payments",
  "Use case diagram for an ATM",
  "Flowchart of a CI/CD pipeline",
  "ER diagram from this SQL schema:\n",
  "Sequence diagram of the main flows in this OpenAPI spec:\n",
  "Class diagram from this code:\n",
];

// Phone photos are often 5–10 MB; downscale to keep uploads fast and well under the API limit.
async function toDataUrl(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * scale), height: Math.round(bmp.height * scale) });
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff"; // transparent PNGs become white, not black, as JPEG
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.85);
}

// whiteboard: create-only Mermaid output (the only language the canvas converter understands).
// initialMode/initialPrompt: deep links such as "Diagram from my code" or "Review".
export function AiPanel({ signedIn, lang, source, onClose, onResult, whiteboard = false, initialMode = "create", initialPrompt = "" }: {
  signedIn: boolean; lang: Lang; source: string; onClose: () => void; onResult: (code: string, mode: "create" | "edit", prompt: string) => void; whiteboard?: boolean;
  initialMode?: "create" | "edit" | "review"; initialPrompt?: string;
}) {
  const [mode, setMode] = useState(initialMode);
  const [target, setTarget] = useState<Lang>(whiteboard ? "mermaid" : lang);
  const [prompt, setPrompt] = useState(initialPrompt);
  const [review, setReview] = useState<string | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needSignIn, setNeedSignIn] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onClose, busy]);

  // Images go to vision; text files (SQL, OpenAPI, source code) are appended to the prompt.
  const attach = async (file?: File | null) => {
    if (!file) return;
    if (file.type.startsWith("image/")) {
      try { setImage(await toDataUrl(file)); setError(null); } catch { setError("Could not read that image"); }
      return;
    }
    if (file.size > 100_000) return setError("Text files must be under 100 KB");
    const text = await file.text().catch(() => null);
    if (text === null || text.includes("\u0000")) return setError("That file isn't text or an image");
    setPrompt((p) => `${p || "Diagram this:"}\n\n--- ${file.name} ---\n${text}`);
    setError(null);
  };

  const submit = async () => {
    setBusy(true); setError(null); setNeedSignIn(false);
    try {
      if (mode === "review") return setReview(await askAi({ mode, lang, prompt, source }));
      const code = await askAi(mode === "create"
        ? { mode, lang: target, prompt, image: image ?? undefined }
        : { mode, lang, prompt, source, image: image ?? undefined });
      onResult(code, mode, prompt);
      onClose();
    } catch (e) {
      setError((e as Error).message);
      setNeedSignIn(e instanceof AiError && e.signIn);
    } finally {
      setBusy(false);
    }
  };

  // Turn the review into an edit request, so one click applies the suggestions.
  const fixReview = () => { setMode("edit"); setPrompt(`Fix these review findings:\n${review}`); setReview(null); };

  const canSubmit = !busy && (mode === "review" ? !!source.trim() : prompt.trim() || image);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm" onClick={() => !busy && onClose()}>
      <aside
        role="dialog" aria-modal="true" aria-label="AI diagram assistant"
        className="flex h-full w-full max-w-md flex-col border-l border-line bg-bg shadow-xl"
        onClick={(e) => e.stopPropagation()}
        onPaste={(e) => attach(e.clipboardData.files[0])}
      >
        <div className="flex h-14 items-center justify-between border-b border-line px-4">
          <h2 className="flex items-center gap-2 font-semibold"><Sparkles size={16} className="text-accent" /> AI assistant</h2>
          <button onClick={onClose} aria-label="Close" className="rounded p-1 text-fg/60 hover:bg-muted hover:text-fg"><X size={16} /></button>
        </div>

          <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
            {!whiteboard && <div role="tablist" className="grid grid-cols-3 rounded-lg border border-line p-0.5 text-sm">
              {(["create", "edit", "review"] as const).map((m) => (
                <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setReview(null); }}
                  className={`rounded-md py-1.5 ${mode === m ? "bg-muted font-medium" : "text-fg/60 hover:text-fg"}`}>
                  {m === "create" ? "New diagram" : m === "edit" ? "Edit current" : "Review"}
                </button>
              ))}
            </div>}

            {mode === "create" && !whiteboard && (
              <label className="flex items-center justify-between text-sm">
                <span className="text-fg/70">Output language</span>
                <select value={target} onChange={(e) => setTarget(e.target.value as Lang)} className="rounded-md border border-line bg-bg px-2 py-1">
                  <option value="plantuml">PlantUML</option>
                  <option value="graphviz">Graphviz</option>
                  <option value="mermaid">Mermaid</option>
                  <option value="d2">D2</option>
                  <option value="bpmn">BPMN</option>
                </select>
              </label>
            )}

            {mode === "review" && (review ? (
              <div className="rounded-lg border border-line p-3 text-sm">
                <p className="mb-2 font-medium">Feedback</p>
                <div className="whitespace-pre-wrap text-fg/80">{review}</div>
                <button onClick={fixReview} className="mt-3 flex h-8 items-center gap-1.5 rounded-md border border-accent/30 bg-accent/10 px-3 text-xs font-medium text-accent hover:bg-accent/15">
                  <Sparkles size={12} /> Fix these issues with AI
                </button>
              </div>
            ) : (
              <p className="text-sm text-fg/70">Get teacher-style feedback on your current diagram: wrong UML notation, missing multiplicities or keys, unclear names and layout.</p>
            ))}

            {mode !== "review" && <textarea
              autoFocus value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={5}
              onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && canSubmit) submit(); }}
              placeholder={mode === "create"
                ? "Describe your diagram… e.g. “Sequence diagram of a user paying with Stripe, including webhooks”"
                : "What should change? e.g. “Add a Redis cache between the API and the database”"}
              aria-label="Describe the diagram"
              className="w-full shrink-0 resize-none rounded-lg border border-line bg-bg p-3 text-base outline-none sm:text-sm focus:ring-2 focus:ring-accent/40"
            />}

            {/* Image input: click, drop, or paste anywhere in the panel */}
            {mode !== "review" && <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); attach(e.dataTransfer.files[0]); }}
              className="rounded-lg border border-dashed border-line p-3 text-sm"
            >
              {image ? (
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image} alt="Attached reference" className="max-h-48 w-full rounded-md object-contain" />
                  <button onClick={() => setImage(null)} aria-label="Remove image" className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white"><X size={12} /></button>
                </div>
              ) : (
                <button onClick={() => fileInput.current?.click()} className="flex w-full flex-col items-center gap-1 py-3 text-fg/60 hover:text-fg">
                  <ImagePlus size={20} />
                  <span>Add a photo, sketch, screenshot, or a file</span>
                  <span className="text-xs text-fg/60">Images, SQL schemas, OpenAPI specs or source code · click, drop or paste</span>
                </button>
              )}
              <input ref={fileInput} type="file" accept="image/*,.sql,.json,.yaml,.yml,.prisma,.graphql,.ts,.tsx,.js,.py,.java,.go,.cs,.rb,.php,.kt,.txt,.md" hidden onChange={(e) => attach(e.target.files?.[0])} />
            </div>}

            {mode === "create" && !prompt && !image && (
              <div className="flex flex-wrap gap-1.5">
                {IDEAS.map((i) => (
                  <button key={i} onClick={() => setPrompt(i)} className="rounded-full border border-line px-2.5 py-1 text-xs text-fg/70 hover:bg-muted hover:text-fg">{i}</button>
                ))}
              </div>
            )}

            {error && (
              <div role="alert" className="flex items-center justify-between gap-3 rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">
                <p>{error}</p>
                {needSignIn && (
                  <SignInButton mode="modal">
                    <button type="button" className="h-8 shrink-0 rounded-md bg-accent px-3 font-medium text-on-accent hover:bg-accent/90">Sign in</button>
                  </SignInButton>
                )}
              </div>
            )}

            <button onClick={submit} disabled={!canSubmit}
              className="mt-auto flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-accent text-sm font-medium text-on-accent hover:bg-accent/90 disabled:opacity-50">
              {busy ? <><Loader2 size={16} className="animate-spin" /> {mode === "review" ? "Reviewing…" : "Drawing…"}</> : <><Sparkles size={16} /> {whiteboard ? "Draw on whiteboard" : mode === "create" ? "Generate diagram" : mode === "edit" ? "Apply changes" : review ? "Review again" : "Review my diagram"}</>}
            </button>
            <p className="text-center text-xs text-fg/60">{signedIn ? "" : "3 free tries a day without an account, 25 with one. "}AI can make mistakes, so check the result.</p>
            <p className="text-center text-xs text-fg/60">Requests go to Google Gemini&apos;s free tier, which may use them to improve Google&apos;s products. Don&apos;t include passwords or secrets.</p>
          </div>
      </aside>
    </div>
  );
}
