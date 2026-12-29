"use client";

import { ASK_KEY } from "@/lib/ask";
import { useEffect, useEffectEvent, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import CodeMirror, { Decoration, EditorView } from "@uiw/react-codemirror";
import { Group, Panel, Separator } from "react-resizable-panels";
import { useTheme } from "next-themes";
import { useAuth, useClerk, Show, SignInButton, UserButton } from "@clerk/nextjs";
import { toast } from "sonner";
import {
  ArrowRightLeft, ChevronDown, Cloud, Download, FolderOpen, LayoutTemplate, Link2, Loader2, Moon, Palette, PenTool, Sparkles, Sun, TriangleAlert, Wand2,
} from "lucide-react";
import { codeLang } from "@/lib/code-lang";
import { EXAMPLES } from "@/lib/examples";
import { renderUrl, type Format } from "@/lib/plantuml";
import { listDocs, newId, putDoc, readDraft, removeDoc, writeDraft, type Doc } from "@/lib/docs";
import { parseShareHash, shareHash } from "@/lib/share";
import { detectKind, detectLang } from "@/lib/lang";
import { svgToPng } from "@/lib/mermaid";
import { krokiUrl } from "@/lib/kroki";
import { renderDiagram } from "@/lib/render";
import { useDiagram } from "@/lib/use-diagram";
import { MERMAID_THEMES, PLANTUML_THEMES, errorLine, findLabel, renameLabel, setMermaidTheme, setPlantUmlTheme, toggleDirection, toggleElk, usesElk } from "@/lib/style";
import { labelAt } from "@/lib/hit-test";
import { SNIPPETS } from "@/lib/snippets";
import { GithubStar } from "./github-star";
import { LogoMark } from "./logo";
import { AiError, AiPanel, askAi } from "./ai-panel";
import { DiagramCanvas, type Pick } from "./diagram-canvas";
import { Library } from "./library";
import { IconBtn, Menu, MenuItem } from "./menu";
import { TemplatePicker } from "./template-picker";

const CODE_PROMPT = "Class diagram (or ER diagram for SQL) from this code. Drop or paste your files below:\n";
const LANG_NAME = { plantuml: "PlantUML", mermaid: "Mermaid", graphviz: "Graphviz", d2: "D2", bpmn: "BPMN" } as const;
const SOURCE_EXT = { plantuml: "puml", mermaid: "mmd", graphviz: "dot", d2: "d2", bpmn: "bpmn" } as const;

// dirty: has edits that are not in the account. Only dirty diagrams join the browser library,
// so opening a template or a shared link never fills it with copies.
type Open = Doc & { dirty: boolean };

const isExample = (source: string) => EXAMPLES.some((e) => e.source === source);

// What the editor starts with: share link, else the last open diagram, else the first template.
function initialDoc(): { doc: Open; badLink: boolean } {
  const shared = parseShareHash(location.hash);
  const badLink = !shared && location.hash.length > 1;
  if (shared) return { doc: { id: newId(), title: shared.title ?? "Shared diagram", source: shared.source, dirty: false }, badLink };
  const d = readDraft();
  if (d) return { doc: { ...d, id: d.id ?? newId(), dirty: d.dirty ?? !isExample(d.source) }, badLink };
  return { doc: { id: newId(), title: EXAMPLES[0].name, source: EXAMPLES[0].source, dirty: false }, badLink };
}

const aiTitle = (prompt: string) =>
  prompt.startsWith("Class diagram (or ER") ? "Diagram from code" : prompt.trim().split("\n")[0].replace(/[:\s]+$/, "").slice(0, 60) || "AI diagram";

async function copyText(text: string, done: string, description?: string) {
  try { await navigator.clipboard.writeText(text); toast.success(done, { description }); }
  catch { toast.error("Your browser blocked the clipboard. Allow clipboard access and try again."); }
}

export function EditorApp() {
  const { isSignedIn } = useAuth();
  const clerk = useClerk();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [doc, setDoc] = useState<Open | null>(null);
  const [view, setView] = useState<"diagram" | "ascii">("diagram");
  const [saving, setSaving] = useState(false);
  const [storageFull, setStorageFull] = useState(false);
  const [panel, setPanel] = useState<"templates" | "library" | "ai" | null>(null);
  const [aiInit, setAiInit] = useState<{ mode?: "create" | "edit" | "review"; prompt?: string }>({});
  const openAi = (init: typeof aiInit = {}) => { setAiInit(init); setPanel("ai"); };
  const [busy, setBusy] = useState<"fix" | "board" | null>(null);
  const [rename, setRename] = useState<{ label: string; x: number; y: number } | null>(null);
  const [layouts, setLayouts] = useState(0); // bumped when the layout changes shape, so the view fits again
  const source = doc?.source ?? null;
  const title = doc?.title ?? "";
  const lang = detectLang(source ?? "");
  const vertical = useMediaQuery("(max-width: 768px)");
  const diagram = useDiagram(source, lang, doc?.id ?? "");
  const broken = !!diagram.error && !diagram.offline;
  const errLine = broken ? errorLine(diagram.error) : null;
  const editorExt = useMemo(() => [
    codeLang[lang],
    EditorView.lineWrapping,
    ...(errLine ? [EditorView.decorations.of((v) => errLine > v.state.doc.lines ? Decoration.none
      : Decoration.set([Decoration.line({ class: "cm-error-line" }).range(v.state.doc.line(errLine).from)]))] : []),
  ], [lang, errLine]);
  const editor = useRef<EditorView | null>(null);
  const current = useRef<Open | null>(null);

  const edit = (patch: Partial<Omit<Doc, "id">>) => setDoc((d) => d && { ...d, ...patch, dirty: true });
  const setSource = (next: string) => edit({ source: next });
  // Every open gets its own id, so what was open before stays in the library.
  const open = (d: Omit<Doc, "id"> & { id?: string }, dirty = false) => {
    setDoc({ ...d, id: d.id ?? newId(), dirty: dirty || !!d.id });
    setRename(null);
    setPanel(null);
  };
  const signInAction = { label: "Sign in", onClick: () => clerk.openSignIn() };
  const aiFailed = (e: unknown) =>
    toast.error((e as Error).message, e instanceof AiError && e.signIn ? { action: signInAction } : undefined);

  const insertSnippet = (code: string) => {
    const v = editor.current;
    if (!v) return;
    const { head } = v.state.selection.main;
    // Start on a fresh line so snippets never splice into the middle of a statement.
    const at = v.state.doc.lineAt(head).to;
    v.dispatch({ changes: { from: at, insert: "\n" + code }, selection: { anchor: at + 1 + code.length }, scrollIntoView: true });
    v.focus();
  };

  const select = (from: number, to = from) => {
    editor.current?.dispatch({ selection: { anchor: from, head: to }, scrollIntoView: true });
    editor.current?.focus();
  };

  // Click a label in the preview to select it in the code; double-click to rename it everywhere.
  const pickLabel = (p: Pick) => {
    const label = source !== null && diagram.svg && labelAt(diagram.svg, p.fx, p.fy);
    if (!label) return;
    if (p.rename) return setRename({ label, x: p.x, y: p.y });
    const pos = findLabel(source, label);
    if (!pos) return void toast(`“${label}” isn't written that way in the code`);
    select(pos.from, pos.to);
  };

  // Browser-only sources, so this runs on mount. A share link is read once and leaves the address bar:
  // otherwise a reload would load it again over the visitor's edits.
  const started = useRef(false);
  const start = useEffectEvent(() => {
    const { doc: first, badLink } = initialDoc();
    if (badLink) toast.error("That share link is not valid");
    // Deep links from the landing page: ?ai=1 (describe) or ?ai=code (diagram from source code/SQL).
    const ai = new URLSearchParams(location.search).get("ai");
    if (ai) {
      let asked = ""; // typed on the home page
      try { asked = sessionStorage.getItem(ASK_KEY) ?? ""; sessionStorage.removeItem(ASK_KEY); } catch {}
      openAi({ prompt: ai === "code" ? CODE_PROMPT : asked });
    }
    if (location.hash || ai) history.replaceState(null, "", "/app");
    setDoc(first);
  });
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    start();
  }, []);

  // A share link opened while the editor is already open only changes the hash.
  const onHash = useEffectEvent(() => {
    if (location.hash.length < 2) return;
    const shared = parseShareHash(location.hash);
    history.replaceState(null, "", "/app");
    if (shared) open({ title: shared.title ?? "Shared diagram", source: shared.source });
    else toast.error("That share link is not valid");
  });
  useEffect(() => {
    const on = () => onHash();
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);

  // Keep every edit in this browser.
  const persist = useEffectEvent((d: Open) => {
    const kept = writeDraft(d) && (!d.dirty || putDoc({ id: d.id, title: d.title, source: d.source, cloudId: d.cloudId }));
    if (!kept && !storageFull) toast.error("This browser is not keeping your work", { description: "Its storage is full or blocked. Save to your account or download the source." });
    if (kept === storageFull) queueMicrotask(() => setStorageFull(!kept));
  });
  useEffect(() => {
    current.current = doc;
    if (doc) persist(doc);
  }, [doc]);

  // SVG of the code as it is now. Throws instead of handing out an older picture when the code has an error.
  const currentSvg = async () => (diagram.svg && diagram.of === source ? diagram.svg : renderDiagram(source ?? "", lang));
  const png = async (scale = 2, bg: string | null = "#fff") => {
    const svg = await currentSvg();
    // PlantUML paints its background via a root style; drop it for transparent exports.
    return svgToPng(bg ? svg : svg.replace(/(<svg[^>]*?)background:[^;"]*;?/, "$1"), scale, bg);
  };

  const copyImage = async () => {
    if (broken) return toast.error("Fix the syntax error first");
    try {
      // Pass the promise straight to ClipboardItem so Safari keeps the user gesture.
      await navigator.clipboard.write([new ClipboardItem({ "image/png": png().then((b) => b ?? Promise.reject()) })]);
      toast.success("Image copied", { description: "Paste it into slides, docs or chat." });
    } catch { toast.error("Your browser blocked copying images. Use Download instead."); }
  };

  const download = async (kind: Format | "source" | "png4" | "pngT") => {
    if (source === null) return;
    const name = title.trim().replace(/[\\/:*?"<>|\s]+/g, "_").slice(0, 80) || "diagram";
    const ext = kind === "source" ? SOURCE_EXT[lang] : kind.startsWith("png") ? "png" : kind;
    try {
      const blob = kind === "source" ? new Blob([source], { type: "text/plain" })
        : kind === "png" ? await png() : kind === "png4" ? await png(4) : kind === "pngT" ? await png(2, null)
        : kind === "svg" ? new Blob([await currentSvg()], { type: "image/svg+xml" })
        : await fetch(renderUrl(source, kind)).then((r) => (r.ok ? r.blob() : null));
      if (!blob) throw new Error();
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `${name}.${ext}` });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000); // Safari reads the file after click() returns
    } catch { toast.error(broken ? "Fix the syntax error, then download again" : "Download failed. Check your connection and try again."); }
  };

  const share = () => source !== null && copyText(`${location.origin}/app#${shareHash(source, title)}`, "Share link copied", "Anyone with the link gets their own copy.");

  // Embeds: a live image URL for Markdown/HTML (GitHub, Notion, docs). Mermaid gets a code block, which GitHub renders natively.
  const copyEmbed = async (html: boolean) => {
    if (source === null) return;
    if (lang === "mermaid") return copyText("```mermaid\n" + source.trim() + "\n```", "Mermaid block copied", "GitHub, GitLab and Notion render it natively.");
    const img = lang === "plantuml" ? renderUrl(source, "svg") : await krokiUrl(lang, source);
    const alt = (title || "diagram").replace(/["\]\[<>&]/g, "");
    return copyText(html ? `<img src="${img}" alt="${alt}">` : `![${alt}](${img})`, html ? "HTML embed copied" : "Markdown embed copied");
  };

  const save = async () => {
    const d = current.current;
    if (!d || saving) return;
    if (!isSignedIn) {
      if (!putDoc(d)) return void toast.error("This browser refused to store the diagram", { action: signInAction });
      return void toast.success("Saved in this browser", { description: "Sign in to open it on your other devices.", action: signInAction });
    }
    setSaving(true);
    try {
      const send = (id?: string | null) => fetch(id ? `/api/diagrams/${id}` : "/api/diagrams", {
        method: id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: d.title, source: d.source }),
      });
      let res = await send(d.cloudId);
      if (res.status === 404 && d.cloudId) res = await send(); // deleted on another device: save it as new
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Save failed. Your work is still kept in this browser.");
      // Edits made while saving are not in the account yet, so that copy stays.
      const kept = listDocs().find((x) => x.id === d.id);
      const same = !kept || (kept.source === d.source && kept.title === d.title);
      if (same) removeDoc(d.id); else putDoc({ ...kept, cloudId: data.id });
      setDoc((c) => (c?.id === d.id ? { ...c, cloudId: data.id, dirty: c.source !== d.source || c.title !== d.title } : c));
      toast.success("Saved");
    } catch (e) {
      toast.error(e instanceof TypeError ? "Could not reach the server. Your work is still kept in this browser." : (e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  // Cmd/Ctrl+S saves.
  const onSaveKey = useEffectEvent(() => void save());
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") { e.preventDefault(); onSaveKey(); }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  // AI: a new diagram opens as its own document; a change to the open one can be undone in one click,
  // since it bypasses the editor's history.
  const applyAi = (code: string, mode: "create" | "edit" = "edit", prompt = "") => {
    const prev = doc;
    if (!prev) return;
    if (mode === "create") {
      open({ title: aiTitle(prompt), source: code }, true);
      return void toast.success("New diagram created", { action: { label: "Undo", onClick: () => setDoc(prev) } });
    }
    edit({ source: code });
    setLayouts((n) => n + 1);
    toast.success("Diagram updated by AI", { action: { label: "Undo", onClick: () => setDoc((d) => (d?.id === prev.id ? { ...d, source: prev.source } : d)) } });
  };

  // Hand Mermaid to /board, which converts it to editable shapes. Other languages are first translated by AI.
  const openInWhiteboard = async () => {
    let code = source ?? "";
    if (lang !== "mermaid") {
      setBusy("board");
      try {
        code = await askAi({ mode: "edit", lang: "mermaid", source: code,
          prompt: `Convert this ${LANG_NAME[lang]} diagram to the equivalent Mermaid diagram. Prefer flowchart, sequenceDiagram or classDiagram so it can become editable shapes. Return only Mermaid.` });
      } catch (e) { return void aiFailed(e); }
      finally { setBusy(null); }
    }
    try { sessionStorage.setItem("umlstudio:to-board", code); } catch {}
    router.push("/board?from=code");
  };

  const fixWithAi = async () => {
    if (!doc) return;
    setBusy("fix");
    try {
      const code = await askAi({ mode: "fix", lang, source: doc.source, error: diagram.error });
      if (current.current?.id === doc.id) applyAi(code);
    } catch (e) { aiFailed(e); }
    finally { setBusy(null); }
  };

  const dark = resolvedTheme === "dark";
  const status = !doc ? "" : saving ? "Saving…" : storageFull ? "Not saved" : doc.dirty ? (doc.cloudId ? "Unsaved changes" : "Saved in this browser") : doc.cloudId ? "Saved to your account" : "";
  const chip = "rounded-md border border-line bg-bg/90 text-fg/70 backdrop-blur hover:text-fg";

  return (
    <div className="flex h-dvh flex-col bg-bg text-fg">
      {/* One row on desktop; on phones the tools drop to a second row so every action stays reachable. */}
      <header className="flex shrink-0 flex-wrap items-center gap-x-1.5 gap-y-1 border-b border-line px-3 py-2 sm:px-4 md:h-14 md:flex-nowrap md:py-0">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold tracking-tight" aria-label="UML Studio home">
          <LogoMark />
          <span className="hidden xl:inline">UML Studio</span>
        </Link>
        <span className="mx-1 hidden h-5 w-px bg-line md:block" />
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <input
            value={title}
            onChange={(e) => edit({ title: e.target.value })}
            onFocus={(e) => e.target.select()}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            placeholder="Untitled"
            aria-label="Diagram title"
            maxLength={200}
            className="h-8 w-full min-w-0 max-w-56 truncate rounded-md bg-transparent px-2 text-base font-medium outline-none hover:bg-muted focus:bg-muted focus:ring-2 focus:ring-accent/40 sm:text-sm"
          />
          <span role="status" title={status === "Unsaved changes" ? "Your edits are kept in this browser. Press Save to update your account." : undefined}
            className={`hidden shrink-0 text-xs lg:inline ${storageFull ? "text-red-600 dark:text-red-400" : "text-fg/60"}`}>{status}</span>
        </div>

        <div className="order-last flex w-full items-center gap-1 md:order-none md:w-auto">
          <button type="button" onClick={() => setPanel("templates")} className="flex h-8 items-center gap-1.5 rounded-md px-2 text-sm text-fg/80 hover:bg-muted hover:text-fg">
            <LayoutTemplate size={15} /> <span>Templates</span>
          </button>
          {source !== null && SNIPPETS[lang].length > 0 && (
            <Menu label={<span className="flex items-center gap-1">Snippets <ChevronDown size={14} /></span>} ariaLabel="Syntax snippets">
              <p className="px-3 pb-1 pt-2 text-xs text-fg/60">{LANG_NAME[lang]} syntax, added below the cursor</p>
              {SNIPPETS[lang].map(([label, code]) => (
                <MenuItem key={label} onClick={() => insertSnippet(code)}>
                  <span className="block">{label}</span>
                  <code className="block truncate font-mono text-[11px] text-fg/60">{code.trim().split("\n")[0]}</code>
                </MenuItem>
              ))}
            </Menu>
          )}
          <button type="button" onClick={() => openAi()}
            className="flex h-8 items-center gap-1.5 rounded-md border border-accent/30 bg-accent/10 px-2.5 text-sm font-medium text-accent hover:bg-accent/20">
            <Sparkles size={14} /> AI
          </button>
          <Link href="/board" className="hidden h-8 items-center gap-1.5 rounded-md px-2 text-sm text-fg/80 hover:bg-muted hover:text-fg lg:flex">
            <PenTool size={14} /> Whiteboard
          </Link>
          <span className="ml-auto flex items-center md:ml-0">
            <IconBtn label="My diagrams" onClick={() => setPanel("library")}><FolderOpen size={16} /></IconBtn>
            <Menu label={<Link2 size={16} />} ariaLabel="Share" align="right">
              <MenuItem onClick={share}>Copy share link</MenuItem>
              <MenuItem onClick={() => copyEmbed(false)}>{lang === "mermaid" ? "Copy Mermaid block" : "Copy Markdown embed"}</MenuItem>
              {lang !== "mermaid" && <MenuItem onClick={() => copyEmbed(true)}>Copy HTML embed</MenuItem>}
            </Menu>
            <Menu label={<Download size={16} />} ariaLabel="Download" align="right">
              <MenuItem onClick={() => download("svg")}>SVG image</MenuItem>
              <MenuItem onClick={() => download("png")}>PNG image</MenuItem>
              <MenuItem onClick={() => download("png4")}>PNG, high resolution (4×)</MenuItem>
              <MenuItem onClick={() => download("pngT")}>PNG, transparent background</MenuItem>
              <MenuItem onClick={copyImage}>Copy image to clipboard</MenuItem>
              {lang === "plantuml" && <MenuItem onClick={() => download("txt")}>ASCII art</MenuItem>}
              <MenuItem onClick={() => download("source")}>{`${LANG_NAME[lang]} source (.${SOURCE_EXT[lang]})`}</MenuItem>
            </Menu>
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={save}
            className="flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent/90 disabled:opacity-60"
            disabled={saving}
            title="Save (Ctrl/⌘+S)"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Cloud size={14} />} Save
          </button>
          <span className="hidden xl:block"><GithubStar /></span>
          <IconBtn label="Toggle theme" onClick={() => setTheme(dark ? "light" : "dark")}>
            <Sun size={16} className="hidden dark:block" /><Moon size={16} className="dark:hidden" />
          </IconBtn>
          <Show when="signed-out">
            <SignInButton mode="modal">
              <button type="button" className="h-8 whitespace-nowrap rounded-md border border-line px-3 text-sm hover:bg-muted">Sign in</button>
            </SignInButton>
          </Show>
          <Show when="signed-in"><UserButton /></Show>
        </div>
      </header>

      {/* Workspace */}
      <Group orientation={vertical ? "vertical" : "horizontal"} className="min-h-0 flex-1">
        <Panel defaultSize="42" minSize="20" className="min-h-0">
          {doc && (
            <CodeMirror
              key={doc.id} // undo must not cross into the diagram that was open before
              value={doc.source}
              onChange={setSource}
              extensions={editorExt}
              onCreateEditor={(v) => { editor.current = v; }}
              theme={dark ? "dark" : "light"}
              height="100%"
              className="h-full text-base sm:text-[13px]"
              basicSetup={{ highlightActiveLine: true, foldGutter: false }}
              aria-label="Diagram source"
            />
          )}
        </Panel>
        <Separator className="relative w-px bg-line outline-none transition-colors before:absolute before:-inset-1.5 before:z-20 hover:bg-accent focus-visible:bg-accent data-[separator=active]:bg-accent aria-[orientation=horizontal]:h-px aria-[orientation=horizontal]:w-full" />
        <Panel minSize="20" className="relative min-h-0">
          {/* Preview toolbar */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-wrap items-center gap-1.5 p-3 text-xs *:pointer-events-auto">
            <span className="hidden rounded-md border border-line bg-bg/90 px-2 py-1 font-medium text-fg/70 backdrop-blur sm:inline">{LANG_NAME[lang]}</span>
            {source !== null && (lang === "plantuml" || lang === "mermaid") && (
              <div className={chip}>
                <Menu label={<span className="flex items-center gap-1 text-xs"><Palette size={12} /> Style</span>} ariaLabel="Diagram style">
                  {lang === "plantuml" ? <>
                    <MenuItem onClick={() => setSource(setPlantUmlTheme(source, null))}>Default</MenuItem>
                    {PLANTUML_THEMES.map((t) => <MenuItem key={t} onClick={() => setSource(setPlantUmlTheme(source, t))}>{t.replace("-outline", " (outline)").replace(/^./, (c) => c.toUpperCase())}</MenuItem>)}
                  </> : <>
                    {MERMAID_THEMES.map((t) => <MenuItem key={t} onClick={() => setSource(setMermaidTheme(source, t))}>{t === "hand-drawn" ? "Hand-drawn" : t.replace(/^./, (c) => c.toUpperCase())}</MenuItem>)}
                    <div className="my-1 border-t border-line" />
                    <MenuItem onClick={() => { setSource(toggleElk(source)); setLayouts((n) => n + 1); }}>{usesElk(source) ? "✓ " : ""}Smart layout (ELK, for big graphs)</MenuItem>
                  </>}
                </Menu>
              </div>
            )}
            {source !== null && toggleDirection(source, lang) !== null && (
              <button type="button" onClick={() => { setSource(toggleDirection(source, lang)!); setLayouts((n) => n + 1); }} title="Swap layout direction (top-down / left-right)" aria-label="Swap layout direction"
                className={`grid size-8 place-items-center ${chip}`}>
                <ArrowRightLeft size={13} />
              </button>
            )}
            {lang === "plantuml" && (
              <div role="group" aria-label="Preview format" className="flex h-8 rounded-md border border-line bg-bg/90 p-0.5 backdrop-blur">
                {(["diagram", "ascii"] as const).map((v) => (
                  <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}
                    className={`rounded px-2.5 ${view === v ? "bg-muted font-medium" : "text-fg/60 hover:text-fg"}`}>
                    {v === "ascii" ? "ASCII" : "Diagram"}
                  </button>
                ))}
              </div>
            )}
            {!diagram.error && (
              <button type="button" onClick={openInWhiteboard} disabled={busy === "board"} title={lang !== "mermaid" ? "AI converts it to an editable whiteboard drawing" : "Convert to an editable whiteboard drawing"}
                className={`flex h-8 items-center gap-1 px-2 ${chip}`}>
                {busy === "board" ? <Loader2 size={12} className="animate-spin" /> : <PenTool size={12} />} Edit on whiteboard
              </button>
            )}
            {broken && !diagram.loading && (
              <span className="flex h-8 items-center gap-1 rounded-md bg-amber-500/15 px-2 text-amber-800 dark:text-amber-300">
                <TriangleAlert size={12} /> Syntax error{errLine ? ` · line ${errLine}` : ""}
              </span>
            )}
            {diagram.loading && diagram.url && <Loader2 size={14} className="animate-spin text-fg/60" aria-label="Rendering" />}
          </div>
          {source !== null && !source.trim() ? (
            <div className="dot-grid grid h-full place-items-center p-6 text-center">
              <div>
                <p className="font-medium">Nothing to draw yet</p>
                <p className="mt-1 text-sm text-fg/70">Type on the left, or start from something.</p>
                <div className="mt-4 flex justify-center gap-2">
                  <button type="button" onClick={() => setPanel("templates")} className="h-9 rounded-md border border-line bg-bg px-3 text-sm hover:bg-muted">Pick a template</button>
                  <button type="button" onClick={() => openAi()} className="h-9 rounded-md bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent/90">Describe it to AI</button>
                </div>
              </div>
            </div>
          ) : view === "ascii" && lang === "plantuml" ? <Ascii source={source ?? ""} /> : (
            <DiagramCanvas url={diagram.url} alt={`${title || "Untitled"} diagram`} fitKey={`${doc?.id}:${layouts}`} faded={!!diagram.error} onPick={pickLabel}>
              {diagram.error && !diagram.loading && (
                <div role="alert" className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-amber-500/40 bg-bg p-3 text-sm shadow-lg">
                  <div className="min-w-0 flex-1 basis-60">
                    <p className="font-medium text-amber-800 dark:text-amber-300">
                      {diagram.offline ? "The preview can't be drawn right now" : `This diagram has a syntax error${errLine ? ` on line ${errLine}` : ""}.`}
                    </p>
                    <p className="mt-1 max-h-24 overflow-y-auto whitespace-pre-wrap break-words text-xs text-fg/70">{diagram.error.replace(/^Line \d+: /, "").slice(0, 400)}</p>
                  </div>
                  {diagram.offline ? (
                    <button type="button" onClick={diagram.retry} className="h-8 rounded-md bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent/90">Try again</button>
                  ) : <span className="flex gap-2">
                    {errLine && <button type="button" className="h-8 rounded-md border border-line px-3 hover:bg-muted"
                      onClick={() => { const v = editor.current; if (v && errLine <= v.state.doc.lines) select(v.state.doc.line(errLine).to); }}>Go to line</button>}
                    <button type="button" onClick={fixWithAi} disabled={busy === "fix"}
                      className="flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 font-medium text-on-accent hover:bg-accent/90 disabled:opacity-60">
                      {busy === "fix" ? <Loader2 size={14} className="animate-spin" /> : <Wand2 size={14} />} Fix with AI
                    </button>
                  </span>}
                </div>
              )}
            </DiagramCanvas>
          )}
          {source?.trim() && !diagram.url && !diagram.error && view === "diagram" && (
            <Loader2 className="absolute left-1/2 top-1/2 -translate-x-1/2 animate-spin text-fg/50" aria-label="Drawing the diagram" />
          )}
        </Panel>
      </Group>

      {rename && source !== null && (
        <RenameLabel {...rename} onClose={() => setRename(null)} onRename={(next) => { setSource(renameLabel(source, rename.label, next)); setRename(null); }} />
      )}
      {panel === "templates" && (
        <TemplatePicker onClose={() => setPanel(null)} onFromCode={() => openAi({ prompt: CODE_PROMPT })} onPick={(t) => open({ title: t.name, source: t.source })} />
      )}
      {panel === "ai" && (
        <AiPanel signedIn={!!isSignedIn} lang={lang} source={source ?? ""} onClose={() => setPanel(null)} onResult={applyAi}
          initialMode={aiInit.mode} initialPrompt={aiInit.prompt} />
      )}
      {panel === "library" && (
        <Library
          signedIn={!!isSignedIn}
          onClose={() => setPanel(null)}
          onOpen={(d) => (detectKind(d.source) === "excalidraw" ? router.push(`/board?id=${d.cloudId}`) : open(d))}
          activeId={doc?.id}
          activeCloudId={doc?.cloudId}
          onDeleted={(id) => setDoc((d) => (d?.cloudId === id ? { ...d, cloudId: null, dirty: true } : d))}
        />
      )}
    </div>
  );
}

function Ascii({ source }: { source: string }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(renderUrl(source, "txt"), { signal: ctrl.signal }).then((r) => r.text()).then(setText)
        .catch(() => { if (!ctrl.signal.aborted) setText("Could not reach the PlantUML server."); });
    }, 350);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [source]);
  return (
    <div className="dot-grid h-full overflow-auto p-6 pt-16" tabIndex={0} role="region" aria-label="ASCII preview">
      {text === null ? <Loader2 className="mx-auto mt-24 animate-spin text-fg/50" aria-label="Rendering" />
        : <pre className="mx-auto w-max rounded-xl border border-line bg-bg p-4 font-mono text-xs leading-tight">{text}</pre>}
    </div>
  );
}

// Small form next to the double-clicked label.
function RenameLabel({ label, x, y, onRename, onClose }: { label: string; x: number; y: number; onRename: (next: string) => void; onClose: () => void }) {
  const [next, setNext] = useState(label);
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); const t = next.trim(); if (t && t !== label) onRename(t); else onClose(); }}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) onClose(); }}
      style={{ left: Math.max(8, Math.min(x - 120, innerWidth - 268)), top: Math.max(8, Math.min(y + 12, innerHeight - 60)) }}
      className="fixed z-50 flex w-64 gap-1 rounded-lg border border-line bg-bg p-1.5 shadow-lg"
    >
      <input autoFocus onFocus={(e) => e.target.select()} value={next} onChange={(e) => setNext(e.target.value)} aria-label={`New name for ${label}`}
        className="h-8 min-w-0 flex-1 rounded-md bg-transparent px-2 text-base outline-none focus:bg-muted sm:text-sm" />
      <button type="submit" className="h-8 rounded-md bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent/90">Rename</button>
    </form>
  );
}

function useMediaQuery(q: string) {
  return useSyncExternalStore(
    (on) => { const m = matchMedia(q); m.addEventListener("change", on); return () => m.removeEventListener("change", on); },
    () => matchMedia(q).matches,
    () => false,
  );
}
