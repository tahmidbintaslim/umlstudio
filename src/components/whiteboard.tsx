"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useAuth, useClerk, SignInButton, UserButton } from "@clerk/nextjs";
import { toast } from "sonner";
import { Cloud, Code2, FileCode2, FolderOpen, Loader2, Moon, Sparkles, Sun } from "lucide-react";
import {
  Excalidraw, MainMenu, WelcomeScreen, convertToExcalidrawElements, exportToBlob, getSceneVersion, restore, serializeAsJSON,
} from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import "@excalidraw/excalidraw/index.css";
import { detectKind } from "@/lib/lang";
import { LogoMark } from "./logo";
import { newId, putDoc, writeDraft } from "@/lib/docs";
import { AiError, AiPanel, askAi } from "./ai-panel";
import { Library } from "./library";
import { IconBtn } from "./menu";
import { Modal } from "./modal";

// The board without an account lives under one key; unsaved edits to an account board live under its own.
const BOARD_KEY = "umlstudio:board";
const boardKey = (cloudId?: string | null) => (cloudId ? `${BOARD_KEY}:${cloudId}` : BOARD_KEY);
const readBoard = (key: string): { scene: string; title?: string } | null => {
  try { const scene = localStorage.getItem(key); return scene ? { scene, title: localStorage.getItem(`${key}:title`) ?? undefined } : null; } catch { return null; }
};
const forgetBoard = (key: string) => { try { localStorage.removeItem(key); localStorage.removeItem(`${key}:title`); } catch {} };

// Mermaid → native Excalidraw shapes (flowchart, sequence, class); other types arrive as one image.
async function mermaidToElements(code: string) {
  const { parseMermaidToExcalidraw } = await import("@excalidraw/mermaid-to-excalidraw");
  const { elements, files } = await parseMermaidToExcalidraw(code, { themeVariables: { fontSize: "16px" } });
  return { elements: convertToExcalidrawElements(elements), files };
}

export default function Whiteboard() {
  const { isSignedIn } = useAuth();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const clerk = useClerk();
  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null);
  const [title, setTitle] = useState("Untitled board");
  const [cloudId, setCloudId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [toCode, setToCode] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const loaded = useRef(false);
  // Which board edits belong to, and the version last loaded or saved: only newer ones are written.
  const board = useRef<{ id: string | null; version: number }>({ id: null, version: -1 });
  const ready = useRef(false);
  const warned = useRef(false);
  const signInAction = { label: "Sign in", onClick: () => clerk.openSignIn() };

  // Drop generated shapes next to existing content and select them so they can be moved as a group.
  const insertMermaid = useCallback(async (code: string) => {
    if (!api) return;
    try {
      const { elements, files } = await mermaidToElements(code);
      const existing = api.getSceneElements();
      const right = existing.reduce((m, e) => Math.max(m, e.x + e.width), 0);
      const dx = existing.length ? right + 80 : 0;
      const placed = elements.map((e) => ({ ...e, x: e.x + dx }));
      if (files) api.addFiles(Object.values(files));
      api.updateScene({
        elements: [...existing, ...placed],
        appState: { selectedElementIds: Object.fromEntries(placed.map((e) => [e.id, true])) },
      });
      api.scrollToContent(placed, { fitToContent: true, animate: true });
    } catch (e) {
      toast.error(`Could not convert that diagram: ${(e as Error).message}`);
    }
  }, [api]);

  // Initial content: cloud board (?id=) > hand-off from the code editor (?from=code) > local draft.
  useEffect(() => {
    if (!api || loaded.current) return;
    loaded.current = true;
    const params = new URLSearchParams(location.search);
    const id = params.get("id");
    if (id) {
      const show = (source: string) => {
        const scene = restore(JSON.parse(source), null, null);
        api.updateScene({ elements: scene.elements, appState: scene.appState });
        if (scene.files) api.addFiles(Object.values(scene.files));
        api.scrollToContent(undefined, { fitToContent: true });
        return getSceneVersion(scene.elements);
      };
      fetch(`/api/diagrams/${encodeURIComponent(id)}`)
        .then(async (r) => (r.ok ? r.json() : Promise.reject((await r.json().catch(() => ({}))).error)))
        .then((d) => {
          if (detectKind(d.source) !== "excalidraw") return router.replace("/app");
          const unsaved = readBoard(boardKey(d.id));
          const version = show(unsaved?.scene ?? d.source);
          board.current = { id: d.id, version };
          ready.current = true;
          setTitle(unsaved?.title ?? d.title); setCloudId(d.id);
          if (unsaved) toast("Your unsaved changes are back", {
            duration: 10_000,
            action: { label: "Use saved version", onClick: () => { forgetBoard(boardKey(d.id)); board.current.version = show(d.source); setTitle(d.title); } },
          });
        })
        .catch((e) => {
          // Not reachable or not theirs: fall back to a new board rather than drawing on one that can't be saved.
          toast.error(typeof e === "string" ? e : "Could not open that board");
          history.replaceState(null, "", "/board");
          ready.current = true;
        });
      return;
    }
    ready.current = true;
    if (params.get("from") === "code") {
      let code = "";
      try { code = sessionStorage.getItem("umlstudio:to-board") ?? ""; sessionStorage.removeItem("umlstudio:to-board"); } catch {}
      history.replaceState(null, "", "/board");
      if (code) void insertMermaid(code);
    }
  }, [api, insertMermaid, router]);

  const save = useCallback(async () => {
    if (!api) return;
    if (!isSignedIn) return toast.success("Saved in this browser", { description: "Sign in to open it on your other devices.", action: { label: "Sign in", onClick: () => clerk.openSignIn() } });
    setSaving(true);
    try {
      const version = getSceneVersion(api.getSceneElementsIncludingDeleted()); // what onChange compares with
      const source = serializeAsJSON(api.getSceneElements(), api.getAppState(), api.getFiles(), "database");
      const send = (id: string | null) => fetch(id ? `/api/diagrams/${id}` : "/api/diagrams", {
        method: id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, source }),
      });
      let res = await send(cloudId);
      if (res.status === 404 && cloudId) res = await send(null); // deleted on another device: save it as new
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(res.status === 400 ? "Board is too large to save (images count toward the limit)" : data.error || "Save failed. Your board is still kept in this browser.");
      const before = boardKey(cloudId);
      board.current = { id: data.id, version };
      setCloudId(data.id);
      forgetBoard(before); // it is in the account now; a leftover copy would come back as a duplicate
      history.replaceState(null, "", `/board?id=${data.id}`);
      toast.success("Board saved");
    } catch (e) {
      toast.error(e instanceof TypeError ? "Could not reach the server. Your board is still kept in this browser." : (e as Error).message);
    } finally {
      setSaving(false);
    }
  }, [api, clerk, cloudId, isSignedIn, title]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") { e.preventDefault(); save(); }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [save]);

  // Sketch → code: AI reads a PNG of the board and returns Mermaid, opened in the code editor.
  const sketchToCode = async () => {
    if (!api) return;
    const elements = api.getSceneElements();
    if (!elements.length) return toast("Draw something first");
    setToCode(true);
    try {
      const blob = await exportToBlob({ elements, appState: { ...api.getAppState(), exportBackground: true, viewBackgroundColor: "#ffffff" }, files: api.getFiles(), mimeType: "image/png", maxWidthOrHeight: 1600 });
      const image = await new Promise<string>((ok, fail) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = fail; r.readAsDataURL(blob); });
      const code = await askAi({ mode: "create", lang: "mermaid", image, prompt: "Convert this whiteboard sketch into a clean Mermaid diagram that keeps every box, label and arrow." });
      const doc = { id: newId(), title: `${title} (from whiteboard)`, source: code };
      putDoc(doc);
      writeDraft({ ...doc, dirty: true });
      router.push("/app");
    } catch (e) {
      toast.error((e as Error).message, e instanceof AiError && e.signIn ? { action: signInAction } : undefined);
      setToCode(false);
    }
  };

  const rename = (next: string) => {
    setTitle(next);
    const key = boardKey(board.current.id);
    try {
      localStorage.setItem(`${key}:title`, next);
      if (api && !localStorage.getItem(key)) localStorage.setItem(key, serializeAsJSON(api.getSceneElements(), api.getAppState(), api.getFiles(), "local"));
    } catch {}
  };

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-bg px-3 text-fg sm:px-4">
        <Link href="/" aria-label="UML Studio home" className="flex items-center gap-2 font-semibold tracking-tight">
          <LogoMark /><span className="hidden lg:inline">UML Studio</span>
        </Link>
        <span className="mx-1 hidden h-5 w-px bg-line sm:block" />
        <input value={title} onChange={(e) => rename(e.target.value)} aria-label="Board title" maxLength={200}
          className="h-8 w-full min-w-0 max-w-48 truncate rounded-md bg-transparent px-2 text-base font-medium outline-none hover:bg-muted focus:bg-muted focus:ring-2 focus:ring-accent/40 sm:text-sm" />
        <button onClick={() => setAiOpen(true)}
          className="flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-accent/30 bg-accent/10 px-3 text-sm font-medium text-accent hover:bg-accent/20">
          <Sparkles size={14} /> AI draw
        </button>
        <button onClick={() => setCodeOpen(true)} className="hidden h-8 shrink-0 items-center gap-1.5 rounded-md px-2 text-sm text-fg/80 hover:bg-muted hover:text-fg md:flex">
          <Code2 size={14} /> From code
        </button>
        <button onClick={sketchToCode} disabled={toCode} title="AI turns this sketch into Mermaid code"
          className="hidden h-8 shrink-0 items-center gap-1.5 rounded-md px-2 text-sm text-fg/80 hover:bg-muted hover:text-fg disabled:opacity-60 md:flex">
          {toCode ? <Loader2 size={14} className="animate-spin" /> : <FileCode2 size={14} />} To code
        </button>
        <div className="ml-auto flex shrink-0 items-center gap-1">
          <Link href="/app" className="hidden h-8 items-center rounded-md px-2 text-sm text-fg/80 hover:bg-muted hover:text-fg lg:flex">Code editor</Link>
          <IconBtn label="My diagrams" className="hidden sm:grid" onClick={() => setLibraryOpen(true)}><FolderOpen size={16} /></IconBtn>
          <IconBtn label="Toggle theme" className="hidden sm:grid" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
            <Sun size={16} className="hidden dark:block" /><Moon size={16} className="dark:hidden" />
          </IconBtn>
          <button onClick={save} disabled={saving} title="Save (Ctrl/⌘+S)"
            className="flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent/90 disabled:opacity-60">
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Cloud size={14} />}
            <span className="hidden sm:inline">Save</span>
          </button>
          {isSignedIn ? <UserButton /> : (
            <SignInButton mode="modal">
              <button className="h-8 whitespace-nowrap rounded-md border border-line px-3 text-sm hover:bg-muted">Sign in</button>
            </SignInButton>
          )}
        </div>
      </header>

      <div className="relative min-h-0 flex-1">
        <Excalidraw
          excalidrawAPI={setApi}
          theme={resolvedTheme === "dark" ? "dark" : "light"}
          // The board kept in this browser. An account board (?id=) loads in the effect above.
          initialData={() => {
            if (new URLSearchParams(location.search).get("id")) return null;
            const kept = readBoard(BOARD_KEY);
            if (kept?.title) setTitle(kept.title);
            try { return kept ? { ...restore(JSON.parse(kept.scene), null, null), scrollToContent: true } : null; } catch { return null; }
          }}
          onChange={(elements, appState, files) => {
            const version = getSceneVersion(elements);
            if (!ready.current || version === board.current.version) return; // pointer moves and selections aren't edits
            board.current.version = version;
            try { localStorage.setItem(boardKey(board.current.id), serializeAsJSON(elements, appState, files, "local")); }
            catch {
              if (!warned.current) toast.error("This browser is not keeping your board", { description: "Its storage is full or blocked. Save to your account or export the file from the menu." });
              warned.current = true;
            }
          }}
        >
          <MainMenu>
            <MainMenu.Item icon={<Code2 size={14} />} onSelect={() => setCodeOpen(true)}>Convert Mermaid code…</MainMenu.Item>
            <MainMenu.Item icon={<FileCode2 size={14} />} onSelect={sketchToCode}>Turn sketch into code</MainMenu.Item>
            <MainMenu.Item icon={<FolderOpen size={14} />} onSelect={() => setLibraryOpen(true)}>My diagrams</MainMenu.Item>
            <MainMenu.Separator />
            <MainMenu.DefaultItems.LoadScene />
            <MainMenu.DefaultItems.SaveToActiveFile />
            <MainMenu.DefaultItems.Export />
            <MainMenu.DefaultItems.SaveAsImage />
            <MainMenu.DefaultItems.ClearCanvas />
            <MainMenu.Separator />
            <MainMenu.DefaultItems.ChangeCanvasBackground />
            <MainMenu.DefaultItems.Help />
          </MainMenu>
          <WelcomeScreen>
            <WelcomeScreen.Hints.ToolbarHint />
            <WelcomeScreen.Hints.MenuHint />
            <WelcomeScreen.Center>
              <WelcomeScreen.Center.Heading>Sketch freely, or let AI draw for you</WelcomeScreen.Center.Heading>
              <WelcomeScreen.Center.Menu>
                <WelcomeScreen.Center.MenuItem onSelect={() => setAiOpen(true)}>Describe a diagram or upload a photo…</WelcomeScreen.Center.MenuItem>
                <WelcomeScreen.Center.MenuItem onSelect={() => setCodeOpen(true)}>Convert Mermaid code…</WelcomeScreen.Center.MenuItem>
                <WelcomeScreen.Center.MenuItemLoadScene />
              </WelcomeScreen.Center.Menu>
            </WelcomeScreen.Center>
          </WelcomeScreen>
        </Excalidraw>
      </div>

      {codeOpen && <FromCode onClose={() => setCodeOpen(false)} onInsert={(code) => { setCodeOpen(false); void insertMermaid(code); }} />}

      {libraryOpen && (
        <Library
          signedIn={!!isSignedIn}
          activeCloudId={cloudId}
          onClose={() => setLibraryOpen(false)}
          onOpen={(d) => {
            // A full load: the canvas reads its board from the address when it mounts.
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination
            if (detectKind(d.source) === "excalidraw") return location.assign(`/board?id=${d.cloudId}`);
            writeDraft({ ...d, id: d.id ?? newId(), dirty: !!d.id });
            router.push("/app");
          }}
        />
      )}

      {aiOpen && (
        <AiPanel whiteboard signedIn={!!isSignedIn} lang="mermaid" source="" onClose={() => setAiOpen(false)}
          onResult={(code) => { void insertMermaid(code); toast.success("Drawn on the whiteboard. Drag to move, double-click to edit."); }} />
      )}
    </div>
  );
}

function FromCode({ onInsert, onClose }: { onInsert: (code: string) => void; onClose: () => void }) {
  const [code, setCode] = useState("");
  return (
    <Modal title="Convert Mermaid code" onClose={onClose} className="max-w-xl">
      <form className="flex flex-col gap-3 p-5" onSubmit={(e) => { e.preventDefault(); if (code.trim()) onInsert(code); }}>
        <label htmlFor="mermaid-code" className="text-sm text-fg/70">Flowcharts, sequence and class diagrams become shapes you can edit. Other types arrive as a picture.</label>
        <textarea id="mermaid-code" autoFocus rows={10} value={code} onChange={(e) => setCode(e.target.value)} spellCheck={false} placeholder={"flowchart LR\n  A[Start] --> B[Next step]"}
          className="w-full resize-y rounded-lg border border-line bg-bg p-3 font-mono text-base outline-none focus:ring-2 focus:ring-accent/40 sm:text-sm" />
        <button type="submit" disabled={!code.trim()} className="h-9 self-end rounded-md bg-accent px-4 text-sm font-medium text-on-accent hover:bg-accent/90 disabled:opacity-50">Add to whiteboard</button>
      </form>
    </Modal>
  );
}
